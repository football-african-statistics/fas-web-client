import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("../../../lib/graphqlClient", () => ({ graphqlRequest: vi.fn() }));

import { graphqlRequest } from "../../../lib/graphqlClient";
import { fetchAcademies, fetchAcademy, toAcademy } from "./academiesApi";

describe("academiesApi", () => {
  beforeEach(() => graphqlRequest.mockReset());

  it("maps the API shape to the directory shape", () => {
    expect(
      toAcademy({
        id: "api-1",
        name: "Génération Foot",
        countryCode: "SN",
        gender: "MIXED",
        founded: 2000,
        ageGroups: [15, 17],
        seniorTeamId: "team-1",
        seniorTeam: { id: "team-1", name: "Génération Foot", slug: "generation-foot" },
      }),
    ).toMatchObject({
      id: "api-1",
      name: "Génération Foot",
      iso: "SN",
      gender: "mixed",
      founded: "2000",
      ageGroups: [15, 17],
      seniorTeamId: "team-1",
      seniorTeam: { id: "team-1", slug: "generation-foot" },
      source: "API",
    });
  });

  it("requests all directory records without auth and maps the page", async () => {
    graphqlRequest.mockResolvedValue({
      academies: {
        items: [{ id: "api-1", name: "Academy", countryCode: "GH", gender: "UNKNOWN" }],
        meta: { total: 1, page: 1, limit: 500, totalPages: 1, hasNextPage: false, hasPreviousPage: false },
      },
    });

    const result = await fetchAcademies({ limit: 500 });

    expect(graphqlRequest).toHaveBeenCalledWith(
      expect.stringContaining("query Academies"),
      { page: 1, limit: 500 },
      { auth: false },
    );
    expect(result.items).toHaveLength(1);
    expect(result.items[0]).toMatchObject({ id: "api-1", iso: "GH", source: "API" });
    expect(result.meta.total).toBe(1);
  });

  it("loads a single academy by id", async () => {
    graphqlRequest.mockResolvedValue({
      academy: { id: "api-1", name: "Academy", countryCode: "GH", gender: "MALE" },
    });

    await expect(fetchAcademy("api-1")).resolves.toMatchObject({ id: "api-1", iso: "GH", gender: "M" });
    expect(graphqlRequest).toHaveBeenCalledWith(
      expect.stringContaining("query Academy"),
      { id: "api-1" },
      { auth: false },
    );
  });
});