import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "../../../test/test-utils";
import { mockGraphqlByOperation, list } from "../../../test/graphqlMock";

vi.mock("../../../lib/graphqlClient", async (orig) => ({
  ...(await orig()),
  graphqlRequest: vi.fn(),
}));
import { graphqlRequest } from "../../../lib/graphqlClient";
import StatsHubPage from "./StatsHubPage";

describe("StatsHubPage", () => {
  beforeEach(() => {
    graphqlRequest.mockReset();
    mockGraphqlByOperation(graphqlRequest);
  });

  it("shows the demo leaderboards (including assists) without API stages", () => {
    render(<StatsHubPage />);
    expect(screen.getByText("Stéphane Bahoken")).toBeInTheDocument();
    expect(screen.getByText("Top assists")).toBeInTheDocument();
  });

  it("shows API top scorers, assists and minutes for the first table stage", async () => {
    mockGraphqlByOperation(graphqlRequest, {
      Stages: { stages: list([
        { id: "ko", competitionId: "c1", name: "Knockout", stageType: "KNOCKOUT" },
        { id: "st1", competitionId: "c1", name: "Regular season", stageType: "ROUND_ROBIN" },
      ]) },
      Competitions: { competitions: list([{ id: "c1", name: "Botola Pro" }]) },
      Teams: { teams: list([{ id: "t1", name: "Wydad AC" }]) },
      Players: { players: list([{ id: "p1", firstName: "Ayoub", lastName: "El Kaabi" }]) },
      TopScorers: (vars) => ({ topScorers: vars.stageId === "st1" ? [{ position: 1, playerId: "p1", teamId: "t1", goals: 9 }] : [] }),
      TopMinutesPlayers: { topMinutesPlayers: [{ position: 1, playerId: "p1", teamId: "t1", minutes: 1980, appearances: 22 }] },
      TopAssists: (vars) => ({ topAssists: vars.stageId === "st1" ? [{ position: 1, playerId: "p1", teamId: "t1", assists: 4 }] : [] }),
    });
    render(<StatsHubPage />);
    expect(await screen.findByRole("option", { name: "Botola Pro · Regular season" })).toBeInTheDocument();
    expect(screen.queryByRole("option", { name: /Knockout/ })).not.toBeInTheDocument();
    await waitFor(() => expect(screen.getAllByText("Ayoub El Kaabi").length).toBe(3));
    expect(screen.getByText("9")).toBeInTheDocument();
    expect(screen.getByText("1,980")).toBeInTheDocument();
    expect(screen.getByText("Top assists")).toBeInTheDocument();
    expect(screen.getByText("4")).toBeInTheDocument();
  });
});
