import { describe, it, expect, vi, beforeEach } from "vitest";
import { Routes, Route } from "react-router-dom";
import { render, screen } from "../../../test/test-utils";
import { mockGraphqlByOperation, list } from "../../../test/graphqlMock";

vi.mock("../../../lib/graphqlClient", async (orig) => ({
  ...(await orig()),
  graphqlRequest: vi.fn(),
}));
import { graphqlRequest } from "../../../lib/graphqlClient";
import MatchDetailPage from "./MatchDetailPage";

const renderAt = (id) =>
  render(
    <Routes><Route path="/match/:id" element={<MatchDetailPage />} /></Routes>,
    { route: `/match/${id}` },
  );

const MATCH = { id: "m1", fixtureId: "f1", homeTeamId: "t1", awayTeamId: "t2", status: "FINISHED", homeScore: 2, awayScore: 1, kickOff: "2026-05-18T18:00:00Z" };

describe("MatchDetailPage", () => {
  beforeEach(() => {
    graphqlRequest.mockReset();
    mockGraphqlByOperation(graphqlRequest);
  });

  it("renders a demo match by its demo id", () => {
    renderAt("mt1");
    expect(screen.getAllByText(/Canon Yaoundé/).length).toBeGreaterThan(0);
  });

  it("renders an API match with scorers, stats, line-ups and officials", async () => {
    mockGraphqlByOperation(graphqlRequest, {
      Match: { match: MATCH },
      Teams: { teams: list([{ id: "t1", name: "Wydad AC" }, { id: "t2", name: "Raja CA" }]) },
      Players: { players: list([{ id: "p1", firstName: "Ayoub", lastName: "El Kaabi", teamId: "t1" }]) },
      MatchEvents: { matchEvents: list([{ id: "e1", matchId: "m1", eventType: "GOAL", minute: 23, playerId: "p1", teamId: "t1" }]) },
      TeamMatchStatistics: { teamMatchStatistics: [
        { teamId: "t1", possession: 55, totalShots: 12 },
        { teamId: "t2", possession: 45, totalShots: 7 },
      ] },
      MatchLineups: { matchLineups: [{ id: "l1", teamId: "t1", playerName: "Y. Bounou", shirtNumber: 1, role: "STARTER", isCaptain: true }] },
      MatchRefereeCrew: { matchRefereeCrew: [{ id: "a1", role: "MAIN", refereeName: "Mustapha Ghorbal", status: "PUBLISHED" }] },
    });
    renderAt("m1");
    expect(await screen.findByText("2 - 1")).toBeInTheDocument();
    expect(await screen.findByText("⚽ Ayoub El Kaabi 23'")).toBeInTheDocument();
    expect(await screen.findByText("55% - 45%")).toBeInTheDocument();
    expect(await screen.findByText("1 · Y. Bounou (C)")).toBeInTheDocument();
    expect(await screen.findByText("Referee: Mustapha Ghorbal")).toBeInTheDocument();
  });

  it("shows not found when the API has no such match", async () => {
    mockGraphqlByOperation(graphqlRequest, { Match: { match: null } });
    renderAt("unknown");
    expect(await screen.findByText("Match not found")).toBeInTheDocument();
  });
});
