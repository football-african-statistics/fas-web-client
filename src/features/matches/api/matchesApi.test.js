import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("../../../lib/graphqlClient", async (orig) => ({
  ...(await orig()),
  graphqlRequest: vi.fn(),
}));
import { graphqlRequest } from "../../../lib/graphqlClient";
import {
  fetchFixtures,
  createFixture,
  updateFixture,
  fetchMatches,
  createMatch,
  updateMatch,
  deleteMatch,
  fetchMatchEvents,
  createMatchEvent,
  fetchMatchLineups,
  fetchTeamMatchStatistics,
  upsertTeamMatchStatistic,
  upsertPlayerMatchStatistic,
  updateMatchEvent,
  deleteMatchEvent,
  createMatchLineup,
  updateMatchLineup,
  deleteMatchLineup,
} from "./matchesApi";

describe("matchesApi", () => {
  beforeEach(() => graphqlRequest.mockReset());

  it("fetchFixtures forwards pagination and does not require auth", async () => {
    graphqlRequest.mockResolvedValueOnce({ fixtures: { items: [], meta: { total: 0 } } });
    await fetchFixtures({ page: 2, limit: 50 });
    const [, vars, opts] = graphqlRequest.mock.calls[0];
    expect(vars).toEqual({ page: 2, limit: 50 });
    expect(opts?.auth).toBeFalsy();
  });

  it("createFixture converts scheduledDate to DateTime and requires auth", async () => {
    graphqlRequest.mockResolvedValueOnce({ fixtureCreate: { id: "f1" } });
    await createFixture({ stageId: "st1", matchdayNumber: 1, scheduledDate: "2026-08-15" });
    const [, vars, opts] = graphqlRequest.mock.calls[0];
    expect(vars.input).toEqual({ stageId: "st1", matchdayNumber: 1, scheduledDate: "2026-08-15T00:00:00.000Z" });
    expect(opts.auth).toBe(true);
  });

  it("updateFixture sends only input with the id inside", async () => {
    graphqlRequest.mockResolvedValueOnce({ fixtureUpdate: { id: "f1" } });
    await updateFixture("f1", { label: "Final" });
    expect(graphqlRequest.mock.calls[0][1]).toEqual({ input: { id: "f1", label: "Final" } });
  });

  it("fetchMatches returns { items, meta }", async () => {
    graphqlRequest.mockResolvedValueOnce({ matches: { items: [{ id: "m1" }], meta: { total: 1 } } });
    await expect(fetchMatches()).resolves.toEqual({ items: [{ id: "m1" }], meta: { total: 1 } });
  });

  it("createMatch normalizes the kick-off (datetime-local) and requires auth", async () => {
    graphqlRequest.mockResolvedValueOnce({ matchCreate: { id: "m1" } });
    await createMatch({ fixtureId: "f1", homeTeamId: "t1", awayTeamId: "t2", kickOff: "2026-08-15T18:00" });
    const [, vars, opts] = graphqlRequest.mock.calls[0];
    expect(vars.input.kickOff).toBe(new Date("2026-08-15T18:00").toISOString());
    expect(opts.auth).toBe(true);
  });

  it("updateMatch sends only input with the id inside (score + status)", async () => {
    graphqlRequest.mockResolvedValueOnce({ matchUpdate: { id: "m1" } });
    await updateMatch("m1", { homeScore: 2, awayScore: 1, status: "FINISHED" });
    expect(graphqlRequest.mock.calls[0][1]).toEqual({ input: { id: "m1", homeScore: 2, awayScore: 1, status: "FINISHED" } });
  });

  it("deleteMatch resolves the boolean result", async () => {
    graphqlRequest.mockResolvedValueOnce({ matchDelete: true });
    await expect(deleteMatch("m1")).resolves.toBe(true);
  });

  it("fetchMatchEvents paginates and createMatchEvent requires auth", async () => {
    graphqlRequest.mockResolvedValueOnce({ matchEvents: { items: [], meta: { total: 0 } } });
    await fetchMatchEvents({ page: 1, limit: 1000 });
    expect(graphqlRequest.mock.calls[0][1]).toEqual({ page: 1, limit: 1000 });

    graphqlRequest.mockResolvedValueOnce({ matchEventCreate: { id: "e1" } });
    await createMatchEvent({ matchId: "m1", teamId: "t1", eventType: "GOAL", minute: 23 });
    const [, vars, opts] = graphqlRequest.mock.calls[1];
    expect(vars.input).toEqual({ matchId: "m1", teamId: "t1", eventType: "GOAL", minute: 23 });
    expect(opts.auth).toBe(true);
  });

  it("match-scoped reads pass the matchId", async () => {
    graphqlRequest.mockResolvedValueOnce({ matchLineups: [] });
    await fetchMatchLineups("m1");
    expect(graphqlRequest.mock.calls[0][1]).toEqual({ matchId: "m1" });

    graphqlRequest.mockResolvedValueOnce({ teamMatchStatistics: [{ teamId: "t1" }] });
    await expect(fetchTeamMatchStatistics("m1")).resolves.toEqual([{ teamId: "t1" }]);
  });

  it("stat upserts send the input and require auth", async () => {
    graphqlRequest.mockResolvedValueOnce({ teamMatchStatisticUpsert: { id: "s1" } });
    await upsertTeamMatchStatistic({ matchId: "m1", teamId: "t1", possession: 54 });
    expect(graphqlRequest.mock.calls[0][1].input).toEqual({ matchId: "m1", teamId: "t1", possession: 54 });
    expect(graphqlRequest.mock.calls[0][2].auth).toBe(true);

    graphqlRequest.mockResolvedValueOnce({ playerMatchStatisticUpsert: { id: "p1" } });
    await upsertPlayerMatchStatistic({ matchId: "m1", playerId: "p1", teamId: "t1", goals: 2 });
    expect(graphqlRequest.mock.calls[1][2].auth).toBe(true);
  });
});

describe("matchesApi — edición de eventos y alineaciones", () => {
  beforeEach(() => graphqlRequest.mockReset());

  it("updateMatchEvent puts the id inside input", async () => {
    graphqlRequest.mockResolvedValueOnce({ matchEventUpdate: "ok" });
    await expect(updateMatchEvent("ev1", { minute: 70 })).resolves.toBe("ok");
    const [query, vars, opts] = graphqlRequest.mock.calls[0];
    expect(query).toContain("matchEventUpdate");
    expect(vars).toEqual({ input: { id: "ev1", minute: 70 } });
    expect(Boolean(opts?.auth)).toBe(true);
  });

  it("deleteMatchEvent sends the id", async () => {
    graphqlRequest.mockResolvedValueOnce({ matchEventDelete: "ok" });
    await expect(deleteMatchEvent("ev1")).resolves.toBe("ok");
    const [query, vars, opts] = graphqlRequest.mock.calls[0];
    expect(query).toContain("matchEventDelete");
    expect(vars).toEqual({ id: "ev1" });
    expect(Boolean(opts?.auth)).toBe(true);
  });

  it("createMatchLineup wraps input", async () => {
    graphqlRequest.mockResolvedValueOnce({ matchLineupCreate: "ok" });
    await expect(createMatchLineup({ matchId: "m1", teamId: "t1", playerId: "p1", role: "STARTER" })).resolves.toBe("ok");
    const [query, vars, opts] = graphqlRequest.mock.calls[0];
    expect(query).toContain("matchLineupCreate");
    expect(vars).toEqual({ input: { matchId: "m1", teamId: "t1", playerId: "p1", role: "STARTER" } });
    expect(Boolean(opts?.auth)).toBe(true);
  });

  it("updateMatchLineup puts the id inside input", async () => {
    graphqlRequest.mockResolvedValueOnce({ matchLineupUpdate: "ok" });
    await expect(updateMatchLineup("l1", { shirtNumber: 9 })).resolves.toBe("ok");
    const [query, vars, opts] = graphqlRequest.mock.calls[0];
    expect(query).toContain("matchLineupUpdate");
    expect(vars).toEqual({ input: { id: "l1", shirtNumber: 9 } });
    expect(Boolean(opts?.auth)).toBe(true);
  });

  it("deleteMatchLineup sends the id", async () => {
    graphqlRequest.mockResolvedValueOnce({ matchLineupDelete: "ok" });
    await expect(deleteMatchLineup("l1")).resolves.toBe("ok");
    const [query, vars, opts] = graphqlRequest.mock.calls[0];
    expect(query).toContain("matchLineupDelete");
    expect(vars).toEqual({ id: "l1" });
    expect(Boolean(opts?.auth)).toBe(true);
  });
});
