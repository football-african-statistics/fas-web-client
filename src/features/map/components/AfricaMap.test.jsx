import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen } from "../../../test/test-utils";

// react-globe.gl renders a WebGL globe via three.js, which jsdom cannot run.
// Replace it with a lightweight stub so we can test AfricaMap's own logic
// (loading state, data fetching, header/search composition).
vi.mock("react-globe.gl", () => ({
  default: () => <div data-testid="globe-stub" />,
}));

import AfricaMap from "./AfricaMap";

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
});
