import { describe, it, expect } from "vitest";
import { isAfricanFeature, isoFromProperties, resolveCountry } from "./mapHelpers";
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
