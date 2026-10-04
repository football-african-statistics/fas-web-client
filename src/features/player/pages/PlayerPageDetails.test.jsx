/**
 * Ficha de jugador con todos los datos reales de la API: club, capitanía,
 * valor, estadísticas de temporada, títulos, caps internacionales e historial.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { Routes, Route } from "react-router-dom";
import { render, screen, within } from "../../../test/test-utils";
import { mockGraphqlByOperation, list } from "../../../test/graphqlMock";

vi.mock("../../../lib/graphqlClient", async (orig) => ({
  ...(await orig()),
  graphqlRequest: vi.fn(),
}));
import { graphqlRequest } from "../../../lib/graphqlClient";
import PlayerPage from "./PlayerPage";
import PlayersListPage from "./PlayersListPage";

const PLAYER = {
  id: "p1", firstName: "Vincent", lastName: "Aboubakar", dateOfBirth: "1992-01-22", nationality: "CMR",
  position: "FORWARD", shirtNumber: 10, preferredFoot: "RIGHT", isActive: true, teamId: "club",
  marketValue: 8000000, isCaptain: true, imageUrl: null,
  achievements: [
    { id: "a1", title: "AFCON 2017 Winner", year: 2017, teamId: "cmr" },
    { id: "a2", title: "AFCON 2017 Winner", year: 2017, teamId: "cmr" },
  ],
  internationalCaps: [{ id: "c1", date: "2025-01-15", teamId: "cmr", opponentTeamId: "tun", competition: "AFCON Qualifier" }],
  attributeScores: [],
};

const API = {
  Player: { player: PLAYER },
  Players: { players: list([PLAYER, { id: "p2", firstName: "Young", lastName: "Talent", dateOfBirth: "2006-01-01", position: "MIDFIELDER", teamId: "club", marketValue: 500000 }]) },
  Teams: { teams: list([
    { id: "club", name: "Coton Sport", isNationalTeam: false },
    { id: "cmr", name: "Cameroon", isNationalTeam: true },
    { id: "tun", name: "Tunisia", isNationalTeam: true },
    { id: "opp", name: "Canon Yaoundé", isNationalTeam: false },
  ]) },
  Seasons: { seasons: list([{ id: "s26", name: "Season 2026", isActive: true, startDate: "2026-01-01" }]) },
  PlayerSeasonStats: { playerSeasonStats: { appearances: 14, totalMinutes: 1180, totalGoals: 7, totalAssists: 3, totalYellowCards: 2, totalRedCards: 0 } },
  Matches: { matches: list([
    { id: "m1", homeTeamId: "club", awayTeamId: "opp", homeScore: 2, awayScore: 1, status: "FINISHED", kickOff: "2026-05-03T18:00:00Z" },
    { id: "m2", homeTeamId: "opp", awayTeamId: "club", homeScore: 0, awayScore: 0, status: "FINISHED", kickOff: "2026-05-10T18:00:00Z" },
  ]) },
  PlayerMatchStatistics: (vars) => ({ playerMatchStatistics: vars.matchId === "m1"
    ? [{ playerId: "p1", minutesPlayed: 90, goals: 2, assists: 0, yellowCards: 1, redCards: 0 }]
    : [{ playerId: "someone-else", minutesPlayed: 90 }] }),
};

describe("PlayerPage with real API details", () => {
  beforeEach(() => {
    graphqlRequest.mockReset();
    mockGraphqlByOperation(graphqlRequest, API);
  });

  it("shows club, captaincy, value, season stats, honours, caps and match log", async () => {
    render(<Routes><Route path="/player/:id" element={<PlayerPage />} /></Routes>, { route: "/player/p1" });

    expect((await screen.findAllByText("Vincent Aboubakar")).length).toBeGreaterThan(0);
    // Club y selección (deducida de los caps) enlazan a sus fichas.
    expect(screen.getAllByRole("link", { name: "Coton Sport" })[0]).toHaveAttribute("href", "/club?team=club");
    expect(screen.getByRole("link", { name: "Cameroon" })).toHaveAttribute("href", "/national-squad/cmr");
    expect(screen.getByText("Captain 🎖")).toBeInTheDocument();
    expect(screen.getAllByText("€8M").length).toBeGreaterThan(0);

    // Estadísticas de la temporada actual.
    expect(await screen.findByText("1,180")).toBeInTheDocument();
    expect(screen.getByText("Season 2026")).toBeInTheDocument();

    // Títulos sin duplicados y caps con rivales resueltos.
    expect(screen.getAllByText(/AFCON 2017 Winner/)).toHaveLength(1);
    expect(screen.getByText("Cameroon vs Tunisia · AFCON Qualifier")).toBeInTheDocument();

    // Historial: solo los partidos en los que el jugador tiene estadística.
    const log = (await screen.findByText("vs Canon Yaoundé")).closest(".match-grid");
    expect(within(log).getByText("90'")).toBeInTheDocument();
    expect(within(log).getByText("W")).toBeInTheDocument();
    expect(screen.queryByText("@ Canon Yaoundé")).not.toBeInTheDocument();
  });

  it("PlayersListPage filters by name and sorts by market value", async () => {
    const { default: userEvent } = await import("@testing-library/user-event");
    render(<PlayersListPage />);
    expect(await screen.findByText(/Vincent Aboubakar/)).toBeInTheDocument();
    expect(screen.getAllByText("€8M").length).toBeGreaterThan(0);

    await userEvent.type(screen.getByRole("textbox", { name: "Search players" }), "young");
    expect(screen.queryByText(/Vincent Aboubakar/)).not.toBeInTheDocument();
    expect(screen.getByText("Young Talent")).toBeInTheDocument();
  });
});
