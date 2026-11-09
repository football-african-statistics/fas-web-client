import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { Routes, Route } from "react-router-dom";
import { render, screen, fireEvent, waitFor, act } from "../../../test/test-utils";

// react-globe.gl renders a WebGL globe via three.js, which jsdom cannot run.
// Replace it with a lightweight stub so we can test AfricaMap's own logic
// (loading state, data fetching, header/search composition). The stub keeps
// the last props it received so the flags layer can be inspected.
const globeProps = { current: null };
vi.mock("react-globe.gl", () => ({
  default: (props) => {
    globeProps.current = props;
    return <div data-testid="globe-stub" />;
  },
}));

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
  });

  it("shows a loading state before the GeoJSON has loaded", () => {
    // Make every fetch hang so the component stays in its loading branch.
    vi.stubGlobal("fetch", vi.fn(() => new Promise(() => {})));
    render(<AfricaMap />);
    expect(screen.getByText(/LOADING 3D PROJECTION/i)).toBeInTheDocument();
  });

  it("fetches the world GeoJSON dataset on mount", () => {
    render(<AfricaMap />);
    expect(fetch).toHaveBeenCalledWith(expect.stringContaining(".geojson"));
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
    const markers = globeProps.current.htmlElementsData;
    // El fixture solo dibuja Nigeria: el resto (con el GeoJSON real, las 5 islas) lleva marcador.
    expect(markers.find((f) => f.country.iso === "NG")).toBeUndefined();
    expect(markers).toHaveLength(53);
    const cv = markers.find((f) => f.country.iso === "CV");
    expect(cv).toMatchObject({ lat: 16.0, lng: -24.0, selected: false });

    const btn = globeProps.current.htmlElement(cv).querySelector("button");
    expect(btn.getAttribute("aria-label")).toBe(cv.country.name);
    expect(btn.querySelector("img").getAttribute("src")).toBe("/flags/cv.png");
    expect(btn.querySelector("img").style.display).toBe("none"); // punto, sin bandera
  });

  it("turns an island marker into its flag on hover", async () => {
    render(<AfricaMap />);
    await screen.findByTestId("globe-stub");
    const cv = globeProps.current.htmlElementsData.find((f) => f.country.iso === "CV");
    const btn = globeProps.current.htmlElement(cv).querySelector("button");
    fireEvent.mouseEnter(btn);
    await waitFor(() => expect(btn.querySelector("img").style.display).toBe("block"));
    fireEvent.mouseLeave(btn);
    await waitFor(() => expect(btn.querySelector("img").style.display).toBe("none"));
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

  it("opens the country page when a marker is clicked", async () => {
    render(
      <Routes>
        <Route path="/" element={<AfricaMap />} />
        <Route path="/country/:slug" element={<div>Country page</div>} />
      </Routes>,
    );
    await screen.findByTestId("globe-stub");
    const cv = globeProps.current.htmlElementsData.find((f) => f.country.iso === "CV");
    globeProps.current.htmlElement(cv).querySelector("button").click();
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

  it("ships a flag image for each country", async () => {
    const { existsSync } = await import("node:fs");
    AFRICA_COUNTRY_LIST.forEach((c) => {
      expect(existsSync(`public/flags/${c.iso.toLowerCase()}.png`), c.iso).toBe(true);
    });
  });
});
