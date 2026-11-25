import { describe, it, expect } from "vitest";
import { eventsToDetail, toMatch, toStandings, toLineups, toStats, toSquadRow, toRealPlayer, buildApiCountry, mainStageOf } from "./convert";
import { pathForApiEntity, nationalTeamPath } from "./apiPaths";

const HOME = { id: "h", name: "Enyimba FC" };
const AWAY = { id: "a", name: "Kano Lions FC" };
const match = (over = {}) => ({ id: "m1", status: "FINISHED", kickOff: "2026-02-01T13:00:00Z", homeScore: 2, awayScore: 1, homeTeam: HOME, awayTeam: AWAY, ...over });
const names = { p1: "Ola Sowe", p2: "Riyad Musa", p3: "Alex Musa", p4: "Ahmed Asante" };
const playerName = (id) => names[id] ?? null;

describe("eventsToDetail", () => {
  it("pairs each goal with the ASSIST of the same team and minute, and sides own goals to the rival", () => {
    const events = [
      { matchId: "m1", eventType: "GOAL", minute: 10, playerId: "p1", teamId: "h" },
      { matchId: "m1", eventType: "ASSIST", minute: 10, playerId: "p2", teamId: "h" },
      { matchId: "m1", eventType: "PENALTY", minute: 50, addedTime: 2, playerId: "p3", teamId: "a" },
      { matchId: "m1", eventType: "OWN_GOAL", minute: 80, playerId: "p4", teamId: "a" },
      { matchId: "m1", eventType: "YELLOW_CARD", minute: 30, playerId: "p3", teamId: "a" },
      { matchId: "other", eventType: "GOAL", minute: 5, playerId: "p1", teamId: "h" },
    ];
    const d = eventsToDetail(match(), events, playerName);
    expect(d.goals).toEqual([
      { min: "10'", player: "Ola Sowe", side: "h", assist: "Riyad Musa" },
      { min: "50+2'", player: "Alex Musa", side: "a", pen: true, assist: null },
      { min: "80'", player: "Ahmed Asante", side: "h", og: true, assist: null },
    ]);
    expect(d.cards).toEqual([{ min: "30'", player: "Alex Musa", side: "a" }]);
  });

  it("returns nothing for a match without events (the match page completes it)", () => {
    expect(eventsToDetail(match(), [], playerName)).toEqual({});
  });
});

describe("toMatch", () => {
  it("uses the ESPN shape with an api- id, FT status and the venue", () => {
    const m = toMatch(match({ stadiumId: "s1", attendance: 9000 }), { stadiumOf: () => ({ name: "Enyimba Stadium", city: { name: "Aba" } }) });
    expect(m).toMatchObject({
      id: "api-m1", apiId: "m1", status: "FT", venue: "Enyimba Stadium", city: "Aba", attendance: 9000,
      home: { team: "Enyimba FC", club: "Enyimba FC", score: 2, apiTeamId: "h" },
      away: { team: "Kano Lions FC", score: 1 },
    });
  });

  it("leaves the score empty for matches not played yet", () => {
    const m = toMatch(match({ status: "SCHEDULED" }));
    expect(m.status).toBe("NS");
    expect(m.home.score).toBeNull();
  });
});

describe("standings, lineups, stats and squads", () => {
  it("builds one table per group, ordered by position", () => {
    const st = toStandings("api-c1", "2026", [
      { position: 2, played: 1, won: 0, drawn: 0, lost: 1, goalsFor: 1, goalsAgainst: 2, goalDifference: -1, points: 0, team: AWAY },
      { position: 1, played: 1, won: 1, drawn: 0, lost: 0, goalsFor: 2, goalsAgainst: 1, goalDifference: 1, points: 3, team: HOME },
    ]);
    expect(st.league).toBe("api-c1");
    expect(st.seasons[0].tables[0].rows.map((r) => [r.pos, r.club, r.pts])).toEqual([[1, "Enyimba FC", 3], [2, "Kano Lions FC", 0]]);
  });

  it("turns API line-ups into ESPN rows and derives the formation from the starters", () => {
    const m = toMatch(match());
    const rows = [
      { teamId: "h", playerId: "g", role: "STARTER", shirtNumber: 1, isGoalkeeper: true },
      ...["d1", "d2", "d3", "d4", "m1", "m2", "m3", "f1", "f2", "f3"].map((id, i) => ({ teamId: "h", playerId: id, role: "STARTER", shirtNumber: i + 2 })),
      { teamId: "h", playerId: "s1", role: "SUBSTITUTE", shirtNumber: 20 },
    ];
    const pos = (id) => ({ name: id.toUpperCase(), pos: id[0] === "d" ? "DF" : id[0] === "m" ? "MF" : id[0] === "f" ? "FW" : "MF" });
    const l = toLineups(m, rows, pos);
    expect(l.h.formation).toBe("4-3-3");
    expect(l.h.players[0]).toEqual(["1", "G", "GK", 1, 0, 0]);
    expect(l.h.players.at(-1)).toEqual(["20", "S1", "MF", 0, 0, 0]);
    expect(l.a).toBeNull();
  });

  it("pairs team statistics as [home, away]", () => {
    const m = toMatch(match());
    expect(toStats(m, [{ teamId: "a", possession: 54, totalShots: 6 }, { teamId: "h", possession: 46, totalShots: 17 }]))
      .toEqual({ possession: [46, 54], shots: [17, 6] });
  });

  it("keeps the squad compact rows and the real player data", () => {
    const p = { id: "p1", firstName: "Yaw", lastName: "Mensah", position: "GOALKEEPER", nationality: "NGA", shirtNumber: 1, isCaptain: true, dateOfBirth: "1993-01-01", heightCm: 177, preferredFoot: "LEFT", marketValue: 2000000 };
    expect(toSquadRow(p)).toEqual(["1", "GK", "NGA", "Yaw Mensah", "captain"]);
    expect(toRealPlayer(p)).toMatchObject({ apiId: "p1", born: "1993-01-01", height: 177, foot: "left", marketValue: 2000000 });
  });
});

describe("buildApiCountry", () => {
  it("adds the leagues and then the cups, with their teams, squads, coaches and ids for the old routes", () => {
    const data = buildApiCountry({
      iso: "ng",
      competitions: [
        { id: "c1", name: "NPFL", competitionType: "LEAGUE", divisionLevel: 1, seasonId: "s" },
        { id: "c2", name: "FA Cup", competitionType: "CUP", divisionLevel: 1, seasonId: "s" },
      ],
      stages: [{ id: "st1", competitionId: "c1", stageType: "ROUND_ROBIN", sortOrder: 1 }],
      seasons: [{ id: "s", name: "Season 2026" }],
      matchesByCompetition: { c1: [match()] },
      standingsByStage: { st1: [{ position: 1, played: 1, won: 1, drawn: 0, lost: 0, goalsFor: 2, goalsAgainst: 1, goalDifference: 1, points: 3, team: HOME }] },
      playersByTeam: { h: [{ id: "p1", firstName: "Yaw", lastName: "Mensah", position: "GOALKEEPER", nationality: "NGA", shirtNumber: 1 }] },
      coaches: [{ id: "co", firstName: "Finidi", lastName: "George", currentTeamId: "h" }],
    });
    expect(data.iso).toBe("NG");
    expect(data.leagues.map((l) => [l.id, Boolean(l.cup)])).toEqual([["api-c1", false], ["api-c2", true]]);
    expect(data.leagues[0]).toMatchObject({ id: "api-c1", name: "NPFL", season: "2026", api: { competitionId: "c1", stageId: "st1" } });
    expect(data.leagues[0].teams.map(([n]) => n)).toEqual(["Enyimba FC", "Kano Lions FC"]);
    expect(data.squads["Enyimba FC"]).toMatchObject({ coach: "Finidi George", squad: [["1", "GK", "NGA", "Yaw Mensah"]] });
    expect(data.ids.team.h).toEqual({ club: "Enyimba FC", leagueId: "api-c1" });
    expect(data.ids.player.p1).toEqual({ club: "Enyimba FC", name: "Yaw Mensah", pos: "GK" });
    expect(data.ids.competition.c1).toBe("api-c1");
    expect(data.ids.match.m1).toEqual({ club: "Enyimba FC", matchId: "api-m1" });
    expect(data.coaches["enyimba-fc"]).toMatchObject({ name: "Finidi George", coached: [["Enyimba FC", null, null]] });
    expect(data.ids.coach.co).toEqual({ club: "Enyimba FC" });
    expect(data.players["enyimba-fc"]["yaw-mensah"].apiId).toBe("p1");
  });

  it("picks the league stage as the main one", () => {
    expect(mainStageOf([{ id: "k", competitionId: "c", stageType: "KNOCKOUT", sortOrder: 0 }, { id: "r", competitionId: "c", stageType: "ROUND_ROBIN", sortOrder: 2 }], "c").id).toBe("r");
  });
});

describe("old API routes → new pages", () => {
  it("maps each kind of entity to its /country path", () => {
    const at = (ref) => ({ iso: "NG", ref });
    expect(pathForApiEntity("team", at({ club: "Enyimba FC" }))).toBe("/country/nigeria/club/enyimba-fc");
    expect(pathForApiEntity("player", at({ club: "Enyimba FC", name: "Yaw Mensah" }))).toBe("/country/nigeria/club/enyimba-fc/player/yaw-mensah");
    expect(pathForApiEntity("competition", at("api-c1"))).toBe("/country/nigeria/league/api-c1");
    expect(pathForApiEntity("match", at({ club: "Enyimba FC" }), "m1")).toBe("/country/nigeria/club/enyimba-fc/match/api-m1");
  });

  it("sends national teams to their national team page", () => {
    expect(nationalTeamPath({ name: "Ghana", isNationalTeam: true })).toBe("/national-teams/GH");
    expect(nationalTeamPath({ name: "Ghana Women", teamGender: "FEMININE" })).toBe("/national-teams/GH?gender=women");
    expect(nationalTeamPath({ name: "Atlantis" })).toBeNull();
  });
});
