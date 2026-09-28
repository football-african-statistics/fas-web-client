import { describe, it, expect } from "vitest";
import { tabOfStatus, toMatchCard, sortForTab, scorerLines, statRows, teamFixtures } from "./matchHelpers";

const names = { t1: "Wydad AC", t2: "Raja CA", t3: "FAR Rabat" };
const teamName = (id) => names[id];

describe("matchHelpers", () => {
  it("tabOfStatus maps API statuses to Match Center tabs", () => {
    expect(tabOfStatus("FINISHED")).toBe("result");
    expect(tabOfStatus("SCHEDULED")).toBe("fixture");
    expect(tabOfStatus("LIVE")).toBe("fixture");
    expect(tabOfStatus("POSTPONED")).toBe("fixture");
    expect(tabOfStatus("CANCELLED")).toBeNull();
  });

  it("toMatchCard resolves names and falls back to dashes", () => {
    const card = toMatchCard(
      { id: "m1", homeTeamId: "t1", awayTeamId: "t9", stadiumId: "s1", status: "FINISHED", homeScore: 2, awayScore: null, kickOff: null },
      { teamName, venueName: () => "Stade Mohammed V", league: "Botola Pro" },
    );
    expect(card).toMatchObject({
      id: "m1", status: "result", league: "Botola Pro", home: "Wydad AC", away: "—",
      homeGoals: 2, awayGoals: 0, venue: "Stade Mohammed V", date: "", time: "",
    });
  });

  it("sortForTab orders results newest-first and fixtures soonest-first", () => {
    const cards = [{ date: "2026-05-01", time: "18:00" }, { date: "2026-05-10", time: "18:00" }];
    expect(sortForTab(cards, "result")[0].date).toBe("2026-05-10");
    expect(sortForTab(cards, "fixture")[0].date).toBe("2026-05-01");
  });

  it("scorerLines keeps goal events of the match, sorted, with suffixes", () => {
    const events = [
      { matchId: "m1", eventType: "GOAL", minute: 61, playerId: "p1" },
      { matchId: "m1", eventType: "YELLOW_CARD", minute: 30, playerId: "p2" },
      { matchId: "m1", eventType: "PENALTY", minute: 23, playerId: "p1" },
      { matchId: "m1", eventType: "OWN_GOAL", minute: 90, addedTime: 2, playerId: "p2" },
      { matchId: "m2", eventType: "GOAL", minute: 5, playerId: "p1" },
    ];
    const player = (id) => ({ p1: "Bahoken", p2: "Eto" })[id];
    expect(scorerLines(events, "m1", player)).toEqual(["Bahoken 23' (pen.)", "Bahoken 61'", "Eto 90+2' (o.g.)"]);
  });

  it("statRows pairs home/away stats and needs both teams", () => {
    const stats = [
      { teamId: "t1", possession: 54, totalShots: 14, shotsOnTarget: 6, corners: 6, fouls: 10, offsides: 2 },
      { teamId: "t2", possession: 46, totalShots: 9, shotsOnTarget: 3, corners: 4, fouls: 12, offsides: null },
    ];
    const rows = statRows(stats, "t1", "t2");
    expect(rows[0]).toEqual({ label: "Possession", value: "54% - 46%" });
    expect(rows.find((r) => r.label === "Offsides").value).toBe("2 - —");
    expect(statRows(stats.slice(0, 1), "t1", "t2")).toEqual([]);
  });

  it("teamFixtures lists the last results (coloured by outcome) plus the next match", () => {
    const matches = [
      { id: "a", homeTeamId: "t1", awayTeamId: "t2", status: "FINISHED", homeScore: 2, awayScore: 1, kickOff: "2026-05-01T18:00:00Z" },
      { id: "b", homeTeamId: "t3", awayTeamId: "t1", status: "FINISHED", homeScore: 1, awayScore: 0, kickOff: "2026-05-08T18:00:00Z" },
      { id: "c", homeTeamId: "t1", awayTeamId: "t3", status: "SCHEDULED", kickOff: "2026-05-20T18:00:00Z" },
      { id: "d", homeTeamId: "t2", awayTeamId: "t3", status: "FINISHED", homeScore: 0, awayScore: 0, kickOff: "2026-05-02T18:00:00Z" },
    ];
    const rows = teamFixtures(matches, "t1", teamName);
    expect(rows.map((r) => r.id)).toEqual(["b", "a", "c"]);
    expect(rows[0].scoreV).toBe("var(--red)");
    expect(rows[1].scoreV).toBe("var(--green)");
    expect(rows[2]).toMatchObject({ next: true, score: "vs", match: "Wydad AC vs FAR Rabat" });
  });
});
