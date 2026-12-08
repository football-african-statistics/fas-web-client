import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "../../../test/test-utils";
import { mockGraphqlByOperation, list } from "../../../test/graphqlMock";

vi.mock("../../../lib/graphqlClient", async (orig) => ({
  ...(await orig()),
  graphqlRequest: vi.fn(),
}));
import { graphqlRequest } from "../../../lib/graphqlClient";
import MatchesAdmin from "./MatchesAdmin";
import { authState } from "../../auth/config/authState";

const API = {
  Matches: {
    matches: list([
      {
        id: "m1",
        fixtureId: "f1",
        homeTeamId: "home-outside-page",
        awayTeamId: "away-outside-page",
        homeTeam: { id: "home-outside-page", name: "Barrões da Massinga FC" },
        awayTeam: { id: "away-outside-page", name: "Matchedje de Maputo" },
        kickOff: "2026-10-03T19:00:00Z",
        status: "SCHEDULED",
      },
    ]),
  },
  Teams: {
    teams: {
      items: [{ id: "home-outside-page", name: "Barrões da Massinga FC" }],
      meta: { total: 2, page: 1, limit: 200, totalPages: 2, hasNextPage: true, hasPreviousPage: false },
    },
  },
  Fixtures: { fixtures: list([{ id: "f1", stageId: "s1", matchdayNumber: 9 }]) },
  Stages: { stages: list([{ id: "s1", competitionId: "c1", name: "Regular Season" }]) },
  Competitions: { competitions: list([{ id: "c1", name: "Moçambola" }]) },
  Stadiums: { stadiums: list([]) },
  Referees: { referees: list([]) },
};

describe("MatchesAdmin", () => {
  beforeEach(() => {
    graphqlRequest.mockReset();
    mockGraphqlByOperation(graphqlRequest, API);
  });

  it("muestra los nombres de equipos aunque no estén en la primera página del catálogo", async () => {
    render(<MatchesAdmin />, { preloadedState: authState("platform_admin") });

    expect(
      await screen.findByText("Barrões da Massinga FC vs Matchedje de Maputo"),
    ).toBeInTheDocument();
    expect(screen.queryByText(/— vs —/)).not.toBeInTheDocument();
  });
});