import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("../../../lib/graphqlClient", async (orig) => ({
  ...(await orig()),
  graphqlRequest: vi.fn(),
}));
import { graphqlRequest } from "../../../lib/graphqlClient";
import { fetchPlayerSeasonStats, fetchTeamSeasonAverages } from "./statsApi";
import { pickCurrentSeason } from "../hooks/useStats";

describe("statsApi", () => {
  beforeEach(() => graphqlRequest.mockReset());

  it("fetchPlayerSeasonStats passes season + player and is public", async () => {
    graphqlRequest.mockResolvedValueOnce({ playerSeasonStats: { totalGoals: 7 } });
    await expect(fetchPlayerSeasonStats("s1", "p1")).resolves.toEqual({ totalGoals: 7 });
    const [, vars, opts] = graphqlRequest.mock.calls[0];
    expect(vars).toEqual({ seasonId: "s1", playerId: "p1" });
    expect(opts?.auth).toBeFalsy();
  });

  it("fetchTeamSeasonAverages passes season + team", async () => {
    graphqlRequest.mockResolvedValueOnce({ teamSeasonAverages: { matchesCounted: 3 } });
    await fetchTeamSeasonAverages("s1", "t1");
    expect(graphqlRequest.mock.calls[0][1]).toEqual({ seasonId: "s1", teamId: "t1" });
  });
});

describe("pickCurrentSeason", () => {
  it("prefers active seasons, then the latest start date", () => {
    const seasons = [
      { id: "old", isActive: false, startDate: "2027-01-01" },
      { id: "a", isActive: true, startDate: "2024-08-01" },
      { id: "b", isActive: true, startDate: "2025-08-01" },
    ];
    expect(pickCurrentSeason(seasons).id).toBe("b");
    expect(pickCurrentSeason(seasons.slice(0, 1)).id).toBe("old");
    expect(pickCurrentSeason([])).toBeNull();
  });
});
