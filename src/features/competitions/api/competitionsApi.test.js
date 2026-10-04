import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("../../../lib/graphqlClient", async (orig) => ({
  ...(await orig()),
  graphqlRequest: vi.fn(),
}));
import { graphqlRequest } from "../../../lib/graphqlClient";
import {
  fetchSeasons,
  createSeason,
  updateSeason,
  deleteSeason,
  fetchCompetitions,
  createCompetition,
  updateCompetition,
  fetchStages,
  createStage,
  updateStage,
  generateLeagueSchedule,
  generateCupBracket,
  generateHybridGroups,
  generateHybridKnockout,
  fetchTopAssists,
  fetchTeamForm,
  searchCompetitions,
} from "./competitionsApi";

describe("competitionsApi", () => {
  beforeEach(() => graphqlRequest.mockReset());

  /* ─── Temporadas ─── */

  it("fetchSeasons forwards pagination and does not require auth", async () => {
    graphqlRequest.mockResolvedValueOnce({ seasons: { items: [{ id: "s1" }], meta: { total: 1 } } });
    const res = await fetchSeasons({ page: 2, limit: 10 });
    expect(res).toEqual({ items: [{ id: "s1" }], meta: { total: 1 } });
    const [, vars, opts] = graphqlRequest.mock.calls[0];
    expect(vars).toEqual({ page: 2, limit: 10 });
    expect(opts?.auth).toBeFalsy();
  });

  it("createSeason converts date-only values to ISO DateTime and requires auth", async () => {
    graphqlRequest.mockResolvedValueOnce({ seasonCreate: { id: "s1" } });
    await createSeason({ code: "2025-26", name: "2025/26", startDate: "2025-08-01", endDate: "2026-05-31" });
    const [, vars, opts] = graphqlRequest.mock.calls[0];
    expect(vars.input).toEqual({
      code: "2025-26",
      name: "2025/26",
      startDate: "2025-08-01T00:00:00.000Z",
      endDate: "2026-05-31T00:00:00.000Z",
    });
    expect(opts.auth).toBe(true);
  });

  it("updateSeason sends only input with the id inside (UpdateSeasonInput)", async () => {
    graphqlRequest.mockResolvedValueOnce({ seasonUpdate: { id: "s1" } });
    await updateSeason("s1", { isActive: false });
    const [, vars] = graphqlRequest.mock.calls[0];
    expect(vars).toEqual({ input: { id: "s1", isActive: false } });
  });

  it("deleteSeason resolves the boolean result", async () => {
    graphqlRequest.mockResolvedValueOnce({ seasonDelete: true });
    await expect(deleteSeason("s1")).resolves.toBe(true);
  });

  /* ─── Competiciones ─── */

  it("fetchCompetitions omits empty filters", async () => {
    graphqlRequest.mockResolvedValueOnce({ competitions: { items: [], meta: { total: 0 } } });
    await fetchCompetitions({ page: 1, limit: 20, name: "", countryCode: undefined });
    const [, vars, opts] = graphqlRequest.mock.calls[0];
    expect(vars).toEqual({ page: 1, limit: 20 });
    expect(opts?.auth).toBeFalsy();
  });

  it("fetchCompetitions forwards the provided filters (including international=false)", async () => {
    graphqlRequest.mockResolvedValueOnce({ competitions: { items: [], meta: { total: 0 } } });
    await fetchCompetitions({ divisionLevel: 1, international: false, countryCode: "MA" });
    const [, vars] = graphqlRequest.mock.calls[0];
    expect(vars).toEqual({ page: 1, limit: 20, divisionLevel: 1, international: false, countryCode: "MA" });
  });

  it("createCompetition sends the input and requires auth", async () => {
    graphqlRequest.mockResolvedValueOnce({ competitionCreate: { id: "c1" } });
    const input = { seasonId: "s1", name: "Botola Pro", code: "MAR-1", competitionType: "LEAGUE" };
    await createCompetition(input);
    const [, vars, opts] = graphqlRequest.mock.calls[0];
    expect(vars.input).toEqual(input);
    expect(opts.auth).toBe(true);
  });

  it("updateCompetition sends only input with the id inside", async () => {
    graphqlRequest.mockResolvedValueOnce({ competitionUpdate: { id: "c1" } });
    await updateCompetition("c1", { name: "Botola Pro Inwi" });
    const [, vars, opts] = graphqlRequest.mock.calls[0];
    expect(vars).toEqual({ input: { id: "c1", name: "Botola Pro Inwi" } });
    expect(opts.auth).toBe(true);
  });

  /* ─── Fases ─── */

  it("fetchStages does not require auth", async () => {
    graphqlRequest.mockResolvedValueOnce({ stages: { items: [], meta: { total: 0 } } });
    await fetchStages({ page: 1, limit: 20 });
    const [, , opts] = graphqlRequest.mock.calls[0];
    expect(opts?.auth).toBeFalsy();
  });

  it("createStage sends the input and requires auth", async () => {
    graphqlRequest.mockResolvedValueOnce({ stageCreate: { id: "st1" } });
    await createStage({ competitionId: "c1", name: "Regular season", stageType: "ROUND_ROBIN" });
    const [, vars, opts] = graphqlRequest.mock.calls[0];
    expect(vars.input).toEqual({ competitionId: "c1", name: "Regular season", stageType: "ROUND_ROBIN" });
    expect(opts.auth).toBe(true);
  });

  it("updateStage sends only input with the id inside", async () => {
    graphqlRequest.mockResolvedValueOnce({ stageUpdate: { id: "st1" } });
    await updateStage("st1", { relegationSpots: 2 });
    const [, vars] = graphqlRequest.mock.calls[0];
    expect(vars).toEqual({ input: { id: "st1", relegationSpots: 2 } });
  });

  /* ─── Generación de calendarios ─── */

  it("schedule generators send their input and require auth", async () => {
    graphqlRequest.mockResolvedValueOnce({ leagueScheduleGenerate: { matchdays: 2, matchesCreated: 2 } });
    await generateLeagueSchedule({ stageId: "st1", teamIds: ["t1", "t2"] });
    expect(graphqlRequest.mock.calls[0][1]).toEqual({ input: { stageId: "st1", teamIds: ["t1", "t2"] } });
    expect(graphqlRequest.mock.calls[0][2].auth).toBe(true);

    graphqlRequest.mockResolvedValueOnce({ cupBracketGenerate: { rounds: 2 } });
    await generateCupBracket({ stageId: "ko", teamIds: ["t1", "t2", "t3", "t4"], legs: 2 });
    expect(graphqlRequest.mock.calls[1][1].input.legs).toBe(2);

    graphqlRequest.mockResolvedValueOnce({ hybridGroupsGenerate: { groupsCreated: 1 } });
    await generateHybridGroups({ competitionId: "c1", groups: [{ name: "Group A", teamIds: ["t1", "t2"], qualifiers: 1 }] });
    expect(graphqlRequest.mock.calls[2][1].input.groups).toHaveLength(1);

    graphqlRequest.mockResolvedValueOnce({ hybridKnockoutGenerate: { knockoutStageId: "ko" } });
    await expect(generateHybridKnockout("c1")).resolves.toEqual({ knockoutStageId: "ko" });
    expect(graphqlRequest.mock.calls[3][1]).toEqual({ competitionId: "c1" });
  });
});

describe("competitionsApi — asistencias, racha y búsqueda", () => {
  beforeEach(() => graphqlRequest.mockReset());

  it("fetchTopAssists is public and forwards the limit", async () => {
    graphqlRequest.mockResolvedValueOnce({ topAssists: "ok" });
    await expect(fetchTopAssists("s1", { limit: 5 })).resolves.toBe("ok");
    const [query, vars, opts] = graphqlRequest.mock.calls[0];
    expect(query).toContain("topAssists");
    expect(vars).toEqual({ stageId: "s1", limit: 5 });
    expect(Boolean(opts?.auth)).toBe(false);
  });

  it("fetchTeamForm defaults to the last 5 matches", async () => {
    graphqlRequest.mockResolvedValueOnce({ teamForm: "ok" });
    await expect(fetchTeamForm("s1", "t1")).resolves.toBe("ok");
    const [query, vars, opts] = graphqlRequest.mock.calls[0];
    expect(query).toContain("teamForm");
    expect(vars).toEqual({ stageId: "s1", teamId: "t1", last: 5 });
    expect(Boolean(opts?.auth)).toBe(false);
  });

  it("searchCompetitions forwards query and limit", async () => {
    graphqlRequest.mockResolvedValueOnce({ competitionsSearch: "ok" });
    await expect(searchCompetitions("nig")).resolves.toBe("ok");
    const [query, vars, opts] = graphqlRequest.mock.calls[0];
    expect(query).toContain("competitionsSearch");
    expect(vars).toEqual({ query: "nig", limit: 10 });
    expect(Boolean(opts?.auth)).toBe(false);
  });
});
