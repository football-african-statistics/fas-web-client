import { describe, it, expect } from "vitest";
import {
  matchesCode,
  pickCompetition,
  stagesOf,
  groupStandings,
  currentRoundTies,
  signed,
  toLeagueRow,
} from "./competitionHelpers";

describe("competitionHelpers", () => {
  it("matchesCode accepts the base code and suffixed editions only", () => {
    expect(matchesCode("AFCON", "AFCON")).toBe(true);
    expect(matchesCode("afcon-2025", "AFCON")).toBe(true);
    expect(matchesCode("AFCONX", "AFCON")).toBe(false);
    expect(matchesCode("CAF-CL-2025", "CAF-CC")).toBe(false);
    expect(matchesCode(undefined, "AFCON")).toBe(false);
  });

  it("pickCompetition prefers active editions, then the most recent", () => {
    const list = [
      { id: "old", code: "AFCON-2023", isActive: false, createdAt: "2023-01-01" },
      { id: "new-inactive", code: "AFCON-2027", isActive: false, createdAt: "2026-01-01" },
      { id: "active", code: "AFCON-2025", isActive: true, createdAt: "2025-01-01" },
      { id: "other", code: "CHAN-2025", isActive: true, createdAt: "2026-02-01" },
    ];
    expect(pickCompetition(list, "AFCON").id).toBe("active");
    expect(pickCompetition(list.filter((c) => !c.isActive), "AFCON").id).toBe("new-inactive");
    expect(pickCompetition(list, "WCQ")).toBeNull();
  });

  it("stagesOf filters by competition and sorts by sortOrder", () => {
    const stages = [
      { id: "ko", competitionId: "c1", sortOrder: 2 },
      { id: "x", competitionId: "c2", sortOrder: 1 },
      { id: "groups", competitionId: "c1", sortOrder: 1 },
    ];
    expect(stagesOf(stages, "c1").map((s) => s.id)).toEqual(["groups", "ko"]);
  });

  it("groupStandings splits rows by group (A→Z) and orders by position", () => {
    const rows = [
      { teamId: "b2", group: "B", position: 2 },
      { teamId: "a1", group: "A", position: 1 },
      { teamId: "b1", group: "B", position: 1 },
    ];
    expect(groupStandings(rows)).toEqual([
      { letter: "A", rows: [rows[1]] },
      { letter: "B", rows: [rows[2], rows[0]] },
    ]);
    expect(groupStandings([{ teamId: "t", position: 1 }])[0].letter).toBeNull();
  });

  it("currentRoundTies returns the most advanced round with teams assigned", () => {
    const bracket = [
      { id: "qf2", round: 1, orderInRound: 2, homeTeamId: "c", awayTeamId: "d" },
      { id: "qf1", round: 1, orderInRound: 1, homeTeamId: "a", awayTeamId: "b" },
      { id: "sf1", round: 2, orderInRound: 1, homeTeamId: "a", awayTeamId: null },
      { id: "f", round: 3, orderInRound: 1, homeTeamId: null, awayTeamId: null },
    ];
    expect(currentRoundTies(bracket).map((t) => t.id)).toEqual(["sf1"]);
    expect(currentRoundTies(bracket.slice(0, 2)).map((t) => t.id)).toEqual(["qf1", "qf2"]);
    expect(currentRoundTies([])).toEqual([]);
  });

  it("signed formats goal difference", () => {
    expect(signed(5)).toBe("+5");
    expect(signed(-3)).toBe("-3");
    expect(signed(0)).toBe("0");
  });

  it("toLeagueRow marks promotion and relegation zones", () => {
    const base = { teamId: "t", played: 10, won: 5, drawn: 2, lost: 3, goalsFor: 12, goalsAgainst: 9, goalDifference: 3, points: 17 };
    const opts = { teamName: "Canon", promotionSpots: 2, relegationSpots: 2, total: 16 };
    expect(toLeagueRow({ ...base, position: 1 }, opts)).toMatchObject({ posV: "g", releg: false, gd: "+3", gdV: "g", name: "Canon", pts: 17 });
    expect(toLeagueRow({ ...base, position: 8 }, opts)).toMatchObject({ posV: "", releg: false });
    expect(toLeagueRow({ ...base, position: 15 }, opts)).toMatchObject({ posV: "r", releg: true, dim: true });
  });
});
