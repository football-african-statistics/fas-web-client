import { describe, it, expect } from "vitest";
import { nationalityName } from "./nationality";

describe("nationalityName", () => {
  it("turns FIFA codes, ISO codes and English names into the country name in the page language", () => {
    expect(nationalityName("EGY", "es")).toBe("Egipto");
    expect(nationalityName("ALG", "es")).toBe("Argelia");
    expect(nationalityName("RSA", "en")).toBe("South Africa");
    expect(nationalityName("NGA", "fr")).toBe("Nigeria");
    expect(nationalityName("France", "es")).toBe("Francia");
    expect(nationalityName("ENG", "es")).toBe("England");
  });

  it("keeps unknown values as they are", () => {
    expect(nationalityName("XYZ", "es")).toBe("XYZ");
    expect(nationalityName(null, "es")).toBeNull();
  });
});
