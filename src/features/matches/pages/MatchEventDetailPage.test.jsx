import { describe, it, expect, vi, beforeEach } from "vitest";
import { Routes, Route } from "react-router-dom";
import { render, screen, userEvent } from "../../../test/test-utils";
import { mockGraphqlByOperation, list } from "../../../test/graphqlMock";

vi.mock("../../../lib/graphqlClient", async (orig) => ({
  ...(await orig()),
  graphqlRequest: vi.fn(),
}));
import { graphqlRequest } from "../../../lib/graphqlClient";
import MatchEventDetailPage from "./MatchEventDetailPage";

const renderAt = (id) =>
  render(
    <Routes>
      <Route path="/match-event/:id" element={<MatchEventDetailPage />} />
      <Route path="/match/:id" element={<div>MATCH PAGE</div>} />
    </Routes>,
    { route: `/match-event/${id}` },
  );

describe("MatchEventDetailPage", () => {
  beforeEach(() => {
    graphqlRequest.mockReset();
    mockGraphqlByOperation(graphqlRequest, {
      MatchEvent: (vars) => ({ matchEvent: vars.id === "e1"
        ? { id: "e1", matchId: "m1", eventType: "GOAL", minute: 45, addedTime: 2, playerId: "p1", secondaryPlayerId: "p2", teamId: "t1", notes: "Header from a corner", createdAt: "2026-05-18T18:47:00Z" }
        : null }),
      Match: { match: { id: "m1", homeTeamId: "t1", awayTeamId: "t2", status: "FINISHED" } },
      Teams: { teams: list([{ id: "t1", name: "Wydad AC" }, { id: "t2", name: "Raja CA" }]) },
      Players: { players: list([
        { id: "p1", firstName: "Ayoub", lastName: "El Kaabi" },
        { id: "p2", firstName: "Yahya", lastName: "Jabrane" },
      ]) },
    });
  });

  it("renders the event with minute, players (scorer + assist), notes and a link to the match", async () => {
    renderAt("e1");
    expect(await screen.findByText("⚽ Goal · 45+2'")).toBeInTheDocument();
    expect(await screen.findByText("Ayoub El Kaabi")).toBeInTheDocument();
    expect(screen.getByText("Assist")).toBeInTheDocument();
    expect(await screen.findByText("Yahya Jabrane")).toBeInTheDocument();
    expect(screen.getByText("Header from a corner")).toBeInTheDocument();

    const matchLinks = await screen.findAllByText("Wydad AC vs Raja CA");
    await userEvent.click(matchLinks[matchLinks.length - 1]);
    expect(await screen.findByText("MATCH PAGE")).toBeInTheDocument();
  });

  it("shows not found for an unknown event", async () => {
    renderAt("missing");
    expect(await screen.findByText("Record not found")).toBeInTheDocument();
  });
});
