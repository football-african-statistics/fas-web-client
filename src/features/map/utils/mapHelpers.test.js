import { describe, it, expect } from "vitest";
import { isAfricanFeature, isoFromProperties, resolveCountry, isOnVisibleSide, centralAngle, fitAltitude, polygonAltitudeFor, ENCLAVE_HOSTS, islandShapePath } from "./mapHelpers";
import { AFRICA_COUNTRIES } from "../data/africaCountries";

describe("mapHelpers", () => {
  describe("isAfricanFeature", () => {
    it("detects African polygons via CONTINENT", () => {
      expect(isAfricanFeature({ CONTINENT: "Africa" })).toBe(true);
      expect(isAfricanFeature({ continent: "Africa" })).toBe(true);
    });
    it("rejects non-African polygons", () => {
      expect(isAfricanFeature({ CONTINENT: "Europe" })).toBe(false);
      expect(isAfricanFeature({})).toBe(false);
    });
  });

  describe("isoFromProperties", () => {
    it("reads ISO_A2 directly", () => {
      expect(isoFromProperties({ ISO_A2: "ng" })).toBe("NG");
    });

    it("falls back to ISO_A2_EH when ISO_A2 is missing", () => {
      expect(isoFromProperties({ ISO_A2_EH: "MA" })).toBe("MA");
    });

    it("falls back to the name map when ISO_A2 is '-99'", () => {
      expect(isoFromProperties({ ISO_A2: "-99", NAME: "Dem. Rep. Congo" })).toBe("CD");
      expect(isoFromProperties({ ISO_A2: "-99", ADMIN: "Ivory Coast" })).toBe("CI");
    });

    it("returns null when nothing resolves", () => {
      expect(isoFromProperties({ ISO_A2: "-99", NAME: "Atlantis" })).toBeNull();
      expect(isoFromProperties({})).toBeNull();
    });
  });

  describe("resolveCountry", () => {
    const lookup = AFRICA_COUNTRIES;

    it("resolves an African polygon to its country data", () => {
      const country = resolveCountry({ CONTINENT: "Africa", ISO_A2: "ZA" }, lookup);
      expect(country).toMatchObject({ iso: "ZA", slug: "south-africa", name: "South Africa" });
    });

    it("does NOT produce the old corrupted 'south-Functional' id", () => {
      const country = resolveCountry({ CONTINENT: "Africa", ISO_A2: "ZA" }, lookup);
      expect(country.slug).toBe("south-africa");
    });

    it("returns null for non-African polygons even if the ISO exists", () => {
      expect(resolveCountry({ CONTINENT: "Europe", ISO_A2: "FR" }, lookup)).toBeNull();
    });

    it("returns null for African polygons missing from the dataset", () => {
      // Western Sahara is not among the 54 UN members in our dataset.
      expect(resolveCountry({ CONTINENT: "Africa", ISO_A2: "EH" }, lookup)).toBeNull();
    });
  });

  it("dataset contains exactly the 54 African countries", () => {
    expect(Object.keys(AFRICA_COUNTRIES)).toHaveLength(54);
  });
});

describe("isOnVisibleSide", () => {
  const pov = { lat: 2, lng: 16, altitude: 1.8 }; // vista inicial del globo, centrada en África

  it("shows points on the face of the globe that looks at the camera", () => {
    expect(isOnVisibleSide(pov, { lat: 26.5, lng: 29.9 })).toBe(true); // Egypt
    expect(isOnVisibleSide(pov, { lat: -20.3, lng: 57.6 })).toBe(true); // Mauritius
    expect(isOnVisibleSide(pov, { lat: 16.0, lng: -24.0 })).toBe(true); // Cabo Verde
  });

  it("hides points behind the globe or past the horizon", () => {
    expect(isOnVisibleSide(pov, { lat: 0, lng: -150 })).toBe(false);
    expect(isOnVisibleSide({ lat: 0, lng: 100, altitude: 1.5 }, { lat: 14.4, lng: -14.5 })).toBe(false); // Senegal
  });

  it("handles a missing point of view", () => {
    expect(isOnVisibleSide(undefined, { lat: 0, lng: 0 })).toBe(false);
  });
});

describe("centralAngle", () => {
  it("is 0 for the same point and π for antipodes", () => {
    expect(centralAngle({ lat: 10, lng: 20 }, { lat: 10, lng: 20 })).toBeCloseTo(0);
    expect(centralAngle({ lat: 0, lng: 0 }, { lat: 0, lng: 180 })).toBeCloseTo(Math.PI);
  });
});

describe("fitAltitude", () => {
  const opts = { base: 1.3, referenceAspect: 1.45, max: 2.8 };

  it("keeps the base altitude on boxes as wide as the reference or wider", () => {
    expect(fitAltitude({ width: 1000, height: 690 }, opts)).toBeCloseTo(1.3, 1);
    expect(fitAltitude({ width: 2000, height: 600 }, opts)).toBe(1.3);
  });

  it("moves the camera away on narrow (portrait) boxes, up to the max", () => {
    expect(fitAltitude({ width: 350, height: 420 }, opts)).toBeCloseTo(1.3 * (1.45 / (350 / 420)));
    expect(fitAltitude({ width: 100, height: 1000 }, opts)).toBe(2.8);
  });

  it("falls back to the base altitude without a measured box", () => {
    expect(fitAltitude({ width: 0, height: 0 }, opts)).toBe(1.3);
  });
});

describe("Somaliland", () => {
  it("resolves to Somalia (one FIFA federation)", () => {
    expect(isoFromProperties({ NAME: "Somaliland", ISO_A2: "-99" })).toBe("SO");
  });
});

describe("polygonAltitudeFor (enclaves)", () => {
  const alt = (hovered) => (iso) => (iso === hovered ? 0.14 : 0.02);

  it("keeps normal countries at their own altitude", () => {
    expect(polygonAltitudeFor("ZA", alt("ZA"))).toBe(0.14);
    expect(polygonAltitudeFor("NG", alt("ZA"))).toBe(0.02);
  });

  it("lifts Lesotho, Eswatini and Gambia above a raised neighbour so they stay clickable", () => {
    expect(polygonAltitudeFor("LS", alt("ZA"))).toBeGreaterThan(0.14);
    expect(polygonAltitudeFor("SZ", alt("MZ"))).toBeGreaterThan(0.14);
    expect(polygonAltitudeFor("GM", alt("SN"))).toBeGreaterThan(0.14);
    expect(polygonAltitudeFor("LS", alt(null))).toBeGreaterThan(0.02);
    expect(Object.keys(ENCLAVE_HOSTS).sort()).toEqual(["GM", "LS", "SZ"]);
  });
});

describe("islandShapePath", () => {
  const square = (x, y, s) => [[[x, y], [x + s, y], [x + s, y + s], [x, y + s], [x, y]]];

  it("escala la isla principal al tamaño pedido", () => {
    const shape = islandShapePath({ type: "Polygon", coordinates: [[[0, 0], [1, 0], [1, 1], [0.5, 1.2], [0, 1], [0, 0]]] }, 100);
    expect(Math.max(shape.width, shape.height)).toBeGreaterThanOrEqual(100);
    expect(Math.max(shape.width, shape.height)).toBeLessThanOrEqual(101);
    expect(shape.paths).toHaveLength(1);
    expect(shape.paths[0]).toMatch(/^M.*Z$/);
  });

  it("deja fuera las islas lejanas (Aldabra, Rodrigues…)", () => {
    const main = [[[55, -4], [55.2, -4], [55.2, -4.2], [55.1, -4.3], [55, -4.2], [55, -4]]];
    const far = square(46, -9, 0.2);
    const shape = islandShapePath({ type: "MultiPolygon", coordinates: [main, far] }, 96, "SC");
    expect(shape.paths).toHaveLength(1);
  });

  it("devuelve null sin geometría", () => {
    expect(islandShapePath(null)).toBeNull();
  });
});
