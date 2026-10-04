import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, userEvent } from "../../../test/test-utils";
import { mockGraphqlByOperation, list } from "../../../test/graphqlMock";

vi.mock("../../../lib/graphqlClient", async (orig) => ({
  ...(await orig()),
  graphqlRequest: vi.fn(),
}));
import { graphqlRequest } from "../../../lib/graphqlClient";
import MatchesPage from "./MatchesPage";

const API = {
  Matches: { matches: list([
    { id: "m1", fixtureId: "f1", homeTeamId: "t1", awayTeamId: "t2", stadiumId: "s1", status: "FINISHED", homeScore: 3, awayScore: 1, kickOff: "2026-05-18T18:00:00Z" },
    { id: "m2", fixtureId: "f1", homeTeamId: "t2", awayTeamId: "t1", status: "SCHEDULED", kickOff: "2026-05-25T18:00:00Z" },
  ]) },
  Teams: { teams: list([{ id: "t1", name: "Wydad AC" }, { id: "t2", name: "Raja CA" }]) },
  Fixtures: { fixtures: list([{ id: "f1", stageId: "st1", matchdayNumber: 1 }]) },
  Stages: { stages: list([{ id: "st1", competitionId: "c1", name: "Regular season" }]) },
  Competitions: { competitions: list([{ id: "c1", name: "Botola Pro" }]) },
  Stadiums: { stadiums: list([{ id: "s1", name: "Stade Mohammed V" }]) },
};

describe("MatchesPage", () => {
  beforeEach(() => {
    graphqlRequest.mockReset();
    mockGraphqlByOperation(graphqlRequest);
  });

  it("shows the demo results while the API has no matches", () => {
    render(<MatchesPage />);
    expect(screen.getByText(/Fixtures & Results/)).toBeInTheDocument();
    expect(screen.getAllByText(/Canon Yaoundé/).length).toBeGreaterThan(0);
  });

  it("lists API results and fixtures with resolved team and competition names", async () => {
    mockGraphqlByOperation(graphqlRequest, API);
    render(<MatchesPage />);
    expect(await screen.findByText("3 - 1")).toBeInTheDocument();
    expect(await screen.findByText("Botola Pro")).toBeInTheDocument();
    expect(screen.queryByText(/Canon Yaoundé/)).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Fixtures" }));
    expect(screen.getAllByText(/Raja CA/).length).toBeGreaterThan(0);
    expect(screen.queryByText("3 - 1")).not.toBeInTheDocument();
  });
});
