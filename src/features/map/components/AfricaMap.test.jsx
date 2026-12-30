import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { Routes, Route } from "react-router-dom";
import { render, screen, fireEvent, waitFor, act } from "../../../test/test-utils";

// react-globe.gl renders a WebGL globe via three.js, which jsdom cannot run.
// Replace it with a lightweight stub so we can test AfricaMap's own logic
// (loading state, data fetching, header/search composition). The stub keeps
// the last props it received so the flags layer can be inspected.
const globeProps = { current: null };
// `globeCrash.on`: el globo lanza al dibujarse (como three.js sin contexto WebGL).
const globeCrash = { on: false };
vi.mock("react-globe.gl", () => ({
  default: (props) => {
    if (globeCrash.on) throw new Error("Error creating WebGL context.");
    globeProps.current = props;
    return <div data-testid="globe-stub" />;
  },
}));
// jsdom no tiene WebGL: por defecto se simula un navegador que sí lo tiene.
const webgl = { ok: true };
vi.mock("../utils/webgl", () => ({ hasWebGL: () => webgl.ok }));

import AfricaMap from "./AfricaMap";
import { AFRICA_COUNTRY_LIST } from "../data/africaCountries";
import { COUNTRY_CENTROIDS } from "../data/countryCentroids";
import { flagMaterial, flagTextureUrl } from "../utils/flagMaterials";

const geoJsonFixture = {
  features: [
    {
      properties: { NAME: "Nigeria", CONTINENT: "Africa", ISO_A2: "NG" },
      geometry: { type: "Polygon", coordinates: [] },
    },
    {
      properties: { NAME: "Togo", CONTINENT: "Africa", ISO_A2: "TG" },
      geometry: { type: "Polygon", coordinates: [[[0, 6], [1.9, 6], [1.9, 11], [0, 11], [0, 6]]] },
    },
  ],
};

// AfricaMap now makes two kinds of fetches: the world GeoJSON (borders) and the
// GraphQL `continentMap` query (stats). Route each by URL; the GraphQL call is
// left to fail so the component exercises its local-fallback path.
const routeFetch = (url) => {
  if (String(url).includes(".geojson")) {
    return Promise.resolve({ ok: true, json: () => Promise.resolve(geoJsonFixture) });
  }
  return Promise.resolve({ ok: false, status: 500, json: () => Promise.resolve({}) });
};

describe("AfricaMap", () => {
  beforeEach(() => {
    vi.stubGlobal("fetch", vi.fn(routeFetch));
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.clearAllMocks();
    webgl.ok = true;
    globeCrash.on = false;
  });

  it("shows a loading state before the GeoJSON has loaded", () => {
    // Make every fetch hang so the component stays in its loading branch.
    vi.stubGlobal("fetch", vi.fn(() => new Promise(() => {})));
    render(<AfricaMap />);
    expect(screen.getByText(/LOADING 3D PROJECTION/i)).toBeInTheDocument();
  });

  it("fetches the world GeoJSON dataset on mount", () => {
    render(<AfricaMap />);
    expect(fetch).toHaveBeenCalledWith(expect.stringContaining(".geojson"), expect.objectContaining({ signal: expect.anything() }));
  });

  it("renders the globe, title and search once data has loaded", async () => {
    render(<AfricaMap />);

    expect(await screen.findByTestId("globe-stub")).toBeInTheDocument();
    expect(screen.getByText(/SELECT A COUNTRY TO EXPLORE/i)).toBeInTheDocument();
    expect(screen.getByPlaceholderText("Search country...")).toBeInTheDocument();
  });

  it("shows no flag markers for countries drawn on the map, only for those without a polygon", async () => {
    render(<AfricaMap />);
    await screen.findByTestId("globe-stub");
    const markers = globeProps.current.htmlElementsData.filter((f) => f.kind === "flag");
    // El fixture solo dibuja Nigeria y Togo: el resto (con el GeoJSON real, las 5 islas) lleva marcador.
    expect(markers.find((f) => f.country.iso === "NG")).toBeUndefined();
    expect(markers).toHaveLength(52);
    const cv = markers.find((f) => f.country.iso === "CV");
    expect(cv).toMatchObject({ lat: 16.0, lng: -24.0, selected: false });

    const btn = globeProps.current.htmlElement(cv).querySelector("button");
    expect(btn.getAttribute("aria-label")).toMatch(/^(Cape|Cabo) Verde$/); // nombre en el idioma de la web
    expect(btn.parentElement.querySelector("[data-hover=shape] img").getAttribute("src")).toBe("/flags/cv.png"); // sin polígono en el fixture: solo la bandera
    expect(btn.parentElement.querySelector("[data-hover=shape]").style.display).toBe("none"); // punto, sin bandera
    expect(btn.parentElement.querySelector("[data-hover=card]").textContent).toMatch(/(Cape|Cabo) Verde/); // ficha como los demás países
  });

  it("shows the island shape with its flag and its card on hover", async () => {
    render(<AfricaMap />);
    await screen.findByTestId("globe-stub");
    const cv = globeProps.current.htmlElementsData.find((f) => f.country?.iso === "CV");
    const btn = globeProps.current.htmlElement(cv).querySelector("button");
    fireEvent.mouseEnter(btn);
    await waitFor(() => expect(btn.parentElement.querySelector("[data-hover=shape]").style.display).toBe("block"));
    expect(btn.parentElement.querySelector("[data-hover=card]").style.display).toBe("block");
    fireEvent.mouseLeave(btn);
    await waitFor(() => expect(btn.parentElement.querySelector("[data-hover=shape]").style.display).toBe("none"));
  });

  it("paints the flag over a country only while it is hovered", async () => {
    render(<AfricaMap />);
    await screen.findByTestId("globe-stub");
    const nigeria = geoJsonFixture.features[0];
    expect(globeProps.current.polygonCapMaterial(nigeria)).toBeUndefined();
    act(() => globeProps.current.onPolygonHover(nigeria));
    expect(globeProps.current.polygonCapMaterial(nigeria)).toBe(flagMaterial("NG"));
    expect(flagMaterial("NG").map).toBeTruthy();
    expect(flagTextureUrl("NG")).toBe("/flags/320/ng.png");
    act(() => globeProps.current.onPolygonHover(null));
    expect(globeProps.current.polygonCapMaterial(nigeria)).toBeUndefined();
  });

  it("raises the island in 3D (with its flag) while its marker is hovered", async () => {
    render(<AfricaMap />);
    await screen.findByTestId("globe-stub");
    const seychelles = { properties: { NAME: "Seychelles", CONTINENT: "Africa", ISO_A2: "SC" } };
    const sc = globeProps.current.htmlElementsData.find((f) => f.country?.iso === "SC");
    const base = globeProps.current.polygonAltitude(seychelles);
    act(() => fireEvent.mouseEnter(globeProps.current.htmlElement(sc).querySelector("button")));
    expect(globeProps.current.polygonAltitude(seychelles)).toBeGreaterThan(base);
    expect(globeProps.current.polygonCapMaterial(seychelles)).toBe(flagMaterial("SC"));
  });

  it("keeps Lesotho above South Africa when South Africa is hovered", async () => {
    render(<AfricaMap />);
    await screen.findByTestId("globe-stub");
    const za = { properties: { NAME: "South Africa", CONTINENT: "Africa", ISO_A2: "ZA" } };
    const ls = { properties: { NAME: "Lesotho", CONTINENT: "Africa", ISO_A2: "LS" } };
    act(() => globeProps.current.onPolygonHover(za));
    expect(globeProps.current.polygonAltitude(ls)).toBeGreaterThan(globeProps.current.polygonAltitude(za));
  });

  const coarseMatchMedia = (query) => ({
    matches: query === "(pointer: coarse)",
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  });

  const labelData = (iso) => globeProps.current.htmlElementsData
    .find((d) => d.kind === "label" && d.iso === iso);

  it("paints a non-interactive HTML label for every African country", async () => {
    render(<AfricaMap />);
    await screen.findByTestId("globe-stub");
    const labels = globeProps.current.htmlElementsData.filter((d) => d.kind === "label");
    expect(labels).toHaveLength(54);
    const ng = labelData("NG");
    // En la vista inicial los países grandes ya muestran su nombre; los pequeños, el ISO.
    expect(ng).toMatchObject({ label: "Nigeria", lat: 9.1, lng: 8.0, detailed: true });
    const el = globeProps.current.htmlElement(ng);
    expect(el.textContent).toBe("Nigeria");
    expect(el.classList.contains("country-label--detailed")).toBe(true);
    expect(el.style.pointerEvents).toBe("none");
    expect(labelData("TG").label).toBe("TG");
    expect(labelData("CV").label).toBe("CV");
    expect(globeProps.current.htmlElement(labelData("CV")).classList.contains("country-label--island")).toBe(true);
  });

  it("reveals all wrapped names when zooming in and returns to ISO codes when zooming far out", async () => {
    render(<AfricaMap />);
    await screen.findByTestId("globe-stub");
    expect(labelData("NG").label).toBe("Nigeria");
    // Zoom profundo: también los países pequeños e islas muestran su nombre localizado.
    act(() => globeProps.current.onZoom({ altitude: 0.6 }));
    expect(labelData("TG").label).toBe("Togo");
    expect(labelData("CV").label).toBe("Cape Verde");
    expect(labelData("CI").label).toMatch(/Côte d.Ivoire/);
    expect(labelData("CI").detailed).toBe(true);
    // Al alejarse mucho vuelven los códigos ISO.
    act(() => globeProps.current.onZoom({ altitude: 2.8 }));
    expect(labelData("NG").label).toBe("NG");
    expect(labelData("NG").detailed).toBe(false);
    expect(labelData("CI").label).toBe("CI");
  });

  it("previews the country on the first touch tap and navigates from the card", async () => {
    const original = window.matchMedia;
    window.matchMedia = vi.fn(coarseMatchMedia);
    try {
      render(
        <Routes>
          <Route path="/" element={<AfricaMap />} />
          <Route path="/country/:slug" element={<div>Country page</div>} />
        </Routes>,
      );
      await screen.findByTestId("globe-stub");
      act(() => globeProps.current.onPolygonClick(geoJsonFixture.features[0], { pointerType: "touch" }));
      expect(screen.queryByText("Country page")).not.toBeInTheDocument();
      expect(screen.getByRole("dialog", { name: "Nigeria" })).toBeInTheDocument();
      fireEvent.click(screen.getByRole("button", { name: "View country" }));
      expect(await screen.findByText("Country page")).toBeInTheDocument();
    } finally {
      window.matchMedia = original;
    }
  });

  it("shows only the fixed preview dialog on touch and hides the globe tooltip", async () => {
    const original = window.matchMedia;
    window.matchMedia = vi.fn(coarseMatchMedia);
    try {
      render(<AfricaMap />);
      await screen.findByTestId("globe-stub");
      const ng = geoJsonFixture.features[0];
      // En táctil el tooltip del globo se desactiva: la ficha es solo la de abajo.
      expect(globeProps.current.polygonLabel(ng)).toBe("");
      act(() => globeProps.current.onPolygonClick(ng, { pointerType: "touch" }));
      const dialog = screen.getByRole("dialog", { name: "Nigeria" });
      expect(dialog).toBeInTheDocument();
      expect(dialog.style.zIndex).toBe("1001");
      expect(screen.getAllByRole("dialog")).toHaveLength(1);
    } finally {
      window.matchMedia = original;
    }
  });

  it("requires a second tap on an island marker in touch mode", async () => {
    const original = window.matchMedia;
    window.matchMedia = vi.fn(coarseMatchMedia);
    try {
      render(
        <Routes>
          <Route path="/" element={<AfricaMap />} />
          <Route path="/country/:slug" element={<div>Country page</div>} />
        </Routes>,
      );
      await screen.findByTestId("globe-stub");
      const cv = globeProps.current.htmlElementsData.find((f) => f.country?.iso === "CV");
      const button = globeProps.current.htmlElement(cv).querySelector("button");
      act(() => button.click());
      expect(screen.queryByText("Country page")).not.toBeInTheDocument();
      expect(screen.getByRole("dialog", { name: /Cape|Cabo/ })).toBeInTheDocument();
      act(() => button.click());
      expect(await screen.findByText("Country page")).toBeInTheDocument();
    } finally {
      window.matchMedia = original;
    }
  });

  it("opens the country page when a marker is clicked", async () => {
    render(
      <Routes>
        <Route path="/" element={<AfricaMap />} />
        <Route path="/country/:slug" element={<div>Country page</div>} />
      </Routes>,
    );
    await screen.findByTestId("globe-stub");
    const cv = globeProps.current.htmlElementsData.find((f) => f.country?.iso === "CV");
    globeProps.current.htmlElement(cv).querySelector("button").click();
    expect(await screen.findByText("Country page")).toBeInTheDocument();
  });
});

describe("AfricaMap without a working 3D globe", () => {
  beforeEach(() => {
    vi.stubGlobal("fetch", vi.fn(routeFetch));
    vi.spyOn(console, "error").mockImplementation(() => {});
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    webgl.ok = true;
    globeCrash.on = false;
  });

  const expectCountryList = async () => {
    expect(await screen.findByText(/3D map isn't available/)).toBeInTheDocument();
    expect(screen.getByPlaceholderText("Search country...")).toBeInTheDocument();
    expect(screen.queryByTestId("globe-stub")).not.toBeInTheDocument();
    expect(screen.getAllByRole("link").filter((a) => a.getAttribute("href")?.startsWith("/country/"))).toHaveLength(54);
  };

  it("lists the 54 countries when the browser has no WebGL (and does not download the borders)", async () => {
    webgl.ok = false;
    render(<AfricaMap />);
    await expectCountryList();
    expect(fetch).not.toHaveBeenCalledWith(expect.stringContaining(".geojson"), expect.anything());
  });

  it("lists the countries when the borders cannot be loaded, instead of loading forever", async () => {
    vi.stubGlobal("fetch", vi.fn((url) => (String(url).includes(".geojson")
      ? Promise.resolve({ ok: false, status: 404, json: () => Promise.resolve({}) })
      : routeFetch(url))));
    render(<AfricaMap />);
    await expectCountryList();
  });

  it("lists the countries when the globe crashes while drawing, keeping the search", async () => {
    globeCrash.on = true;
    render(<AfricaMap />);
    await expectCountryList();
  });

  it("shows the search while the borders are still loading", () => {
    vi.stubGlobal("fetch", vi.fn(() => new Promise(() => {})));
    render(<AfricaMap />);
    expect(screen.getByText(/LOADING 3D PROJECTION/i)).toBeInTheDocument();
    expect(screen.getByPlaceholderText("Search country...")).toBeInTheDocument();
  });

  it("filters the list with the search (accents ignored) and opens the country page", async () => {
    webgl.ok = false;
    render(
      <Routes>
        <Route path="/" element={<AfricaMap />} />
        <Route path="/country/:slug" element={<div>Country page</div>} />
      </Routes>,
    );
    fireEvent.change(screen.getByPlaceholderText("Search country..."), { target: { value: "cote" } });
    const links = screen.getAllByRole("link").filter((a) => a.getAttribute("href")?.startsWith("/country/"));
    expect(links.map((a) => a.getAttribute("href"))).toEqual(["/country/ivory-coast"]);
    fireEvent.change(screen.getByPlaceholderText("Search country..."), { target: { value: "zzz" } });
    expect(screen.getAllByText("No country matches your search.").length).toBeGreaterThan(0);
    fireEvent.change(screen.getByPlaceholderText("Search country..."), { target: { value: "lesoth" } });
    fireEvent.click(screen.getByRole("link", { name: /Lesotho/ }));
    expect(await screen.findByText("Country page")).toBeInTheDocument();
  });
});

describe("country centroids and flags", () => {
  it("has a reference point for each of the 54 countries", () => {
    expect(AFRICA_COUNTRY_LIST).toHaveLength(54);
    AFRICA_COUNTRY_LIST.forEach((c) => {
      expect(COUNTRY_CENTROIDS[c.iso], c.iso).toBeDefined();
    });
  });

  it("ships map borders with a polygon for each of the 54 countries, islands included", async () => {
    const { readFileSync } = await import("node:fs");
    const { resolveCountry } = await import("../utils/mapHelpers");
    const geo = JSON.parse(readFileSync("public/geo/countries.geojson", "utf8"));
    const lookup = Object.fromEntries(AFRICA_COUNTRY_LIST.map((c) => [c.iso, c]));
    const drawn = new Set(geo.features.map((f) => resolveCountry(f.properties, lookup)?.iso).filter(Boolean));
    expect([...drawn].sort()).toEqual(AFRICA_COUNTRY_LIST.map((c) => c.iso).sort());
  });

  it("ships a flag image for each country", async () => {
    const { existsSync } = await import("node:fs");
    AFRICA_COUNTRY_LIST.forEach((c) => {
      expect(existsSync(`public/flags/${c.iso.toLowerCase()}.png`), c.iso).toBe(true);
    });
  });
});
