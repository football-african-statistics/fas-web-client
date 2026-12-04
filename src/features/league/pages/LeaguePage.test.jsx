import { describe, it, expect, vi, beforeEach } from "vitest";
import { embed } from "../../../test/graphqlMock";
import { render, screen, waitFor } from "../../../test/test-utils";

vi.mock("../../../lib/graphqlClient", async (orig) => ({
  ...(await orig()),
  graphqlRequest: vi.fn(),
}));
import { graphqlRequest } from "../../../lib/graphqlClient";
import LeaguePage from "./LeaguePage";

const meta = { total: 1, page: 1, limit: 100, totalPages: 1, hasNextPage: false, hasPreviousPage: false };
const list = (items) => ({ items, meta: { ...meta, total: items.length } });

/** Responde según la operación; `data` sobrescribe los listados vacíos. */
const mockApi = (data = {}) => {
  const d = { competitions: [], stages: [], teams: [], players: [], standings: [], scorers: [], minutes: [], assists: [], forms: {}, ...data };
  graphqlRequest.mockImplementation((query, vars) => {
    if (query.includes("query Competitions")) return Promise.resolve({ competitions: list(d.competitions) });
    if (query.includes("query Stages")) return Promise.resolve({ stages: list(d.stages) });
    if (query.includes("query Teams")) return Promise.resolve({ teams: list(d.teams) });
    if (query.includes("query Players")) return Promise.resolve({ players: list(d.players) });
    if (query.includes("query Standings")) return Promise.resolve({ standings: embed(d.standings, d) });
    if (query.includes("query TopScorers")) return Promise.resolve({ topScorers: embed(d.scorers, d) });
    if (query.includes("query TopMinutesPlayers")) return Promise.resolve({ topMinutesPlayers: embed(d.minutes, d) });
    if (query.includes("query TopAssists")) return Promise.resolve({ topAssists: embed(d.assists, d) });
    if (query.includes("query TeamForm")) return Promise.resolve({ teamForm: { teamId: vars.teamId, form: d.forms[vars.teamId] ?? "", results: [] } });
    return Promise.resolve({});
  });
};

describe("LeaguePage", () => {
  beforeEach(() => {
    graphqlRequest.mockReset();
    mockApi();
  });

  it("renders the demo league header and side panels when no league is in the API", () => {
    render(<LeaguePage />);
    expect(screen.getByText("MTN Elite One — 2024/25")).toBeInTheDocument();
    expect(screen.getByText(/Top Scorers/)).toBeInTheDocument();
  });

  it("renders the first active national league from the API", async () => {
    mockApi({
      competitions: [{ id: "c1", code: "MAR-BOTOLA", name: "Botola Pro", competitionType: "LEAGUE", countryCode: "MA", isActive: true }],
      stages: [{ id: "st1", competitionId: "c1", name: "Regular season", stageType: "ROUND_ROBIN", sortOrder: 1, promotionSpots: 1, relegationSpots: 1 }],
      teams: [{ id: "t1", name: "Wydad AC" }, { id: "t2", name: "Raja CA" }],
      players: [{ id: "p1", firstName: "Ayoub", lastName: "El Kaabi" }],
      standings: [
        { id: "s1", teamId: "t1", position: 1, played: 2, won: 2, drawn: 0, lost: 0, goalsFor: 4, goalsAgainst: 1, goalDifference: 3, points: 6 },
        { id: "s2", teamId: "t2", position: 2, played: 2, won: 0, drawn: 0, lost: 2, goalsFor: 1, goalsAgainst: 4, goalDifference: -3, points: 0 },
      ],
      scorers: [{ position: 1, playerId: "p1", teamId: "t1", goals: 3 }],
    });
    render(<LeaguePage />);
    expect(await screen.findByText("Regular season")).toBeInTheDocument();
    expect(screen.getAllByText("Botola Pro").length).toBeGreaterThan(0);
    expect(await screen.findByText("Raja CA")).toBeInTheDocument();
    expect(await screen.findByText("Ayoub El Kaabi")).toBeInTheDocument();
    expect(screen.queryByText("MTN Elite One — 2024/25")).not.toBeInTheDocument();
  });

  it("shows each team's real form (most recent on the right) and the top assists", async () => {
    mockApi({
      competitions: [{ id: "c1", code: "NGA-NPFL", name: "NPFL", competitionType: "LEAGUE", countryCode: "NG", isActive: true }],
      stages: [{ id: "st1", competitionId: "c1", name: "Regular season", stageType: "ROUND_ROBIN", sortOrder: 1 }],
      teams: [{ id: "t1", name: "Enyimba FC" }],
      players: [{ id: "p1", firstName: "Chidi", lastName: "Okafor" }],
      standings: [{ id: "s1", teamId: "t1", position: 1, played: 3, won: 2, drawn: 0, lost: 1, goalsFor: 5, goalsAgainst: 2, goalDifference: 3, points: 6 }],
      assists: [{ position: 1, playerId: "p1", teamId: "t1", assists: 4 }],
      forms: { t1: "LWW" },
    });
    render(<LeaguePage />);
    expect(await screen.findByText(/Top Assists/)).toBeInTheDocument();
    expect(screen.getByText("Chidi Okafor")).toBeInTheDocument();
    await waitFor(() => {
      const pills = [...document.querySelectorAll(".form-pills .fp")].map((n) => n.textContent);
      expect(pills).toEqual(["W", "W", "L"]);
    });
    const call = graphqlRequest.mock.calls.find((c) => c[0].includes("query TeamForm"));
    expect(call[1]).toEqual({ stageId: "st1", teamId: "t1", last: 5 });
  });
});
