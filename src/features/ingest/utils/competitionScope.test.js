import { describe, expect, it } from "vitest";
import { competitionScopeReferences } from "./competitionScope";

describe("competitionScopeReferences", () => {
  it("devuelve vacío sin federación o sin país ISO válido", () => {
    expect(competitionScopeReferences(null)).toEqual({});
    expect(competitionScopeReferences({ id: "fed-1" })).toEqual({});
    expect(
      competitionScopeReferences({ id: "fed-1", country: { isoCode: "CMR" } }),
    ).toEqual({});
  });

  it("emite federación y país sólo cuando ambos fueron confirmados", () => {
    expect(
      competitionScopeReferences({
        id: "fed-1",
        country: { isoCode: "cm" },
      }),
    ).toEqual({
      competitionFederationId: "fed-1",
      competitionCountryCode: "CM",
    });
  });
});