import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "../../../test/test-utils";
import { mockGraphqlByOperation, list } from "../../../test/graphqlMock";

vi.mock("../../../lib/graphqlClient", async (orig) => ({
  ...(await orig()),
  graphqlRequest: vi.fn(),
}));
import { graphqlRequest } from "../../../lib/graphqlClient";
import NationalSquadPage from "./NationalSquadPage";

const squadPlayer = (over) => ({ shirtNumber: null, position: "MF", clubTeamId: null, caps: 0, marketValue: null, isCaptain: false, ...over });

describe("NationalSquadPage", () => {
  beforeEach(() => {
    graphqlRequest.mockReset();
    mockGraphqlByOperation(graphqlRequest);
  });

  it("renders the hero title", () => {
    render(<NationalSquadPage />);
    expect(screen.getByText(/Cameroon — Indomitable Lions/)).toBeInTheDocument();
  });

  it("renders the full squad card", () => {
    render(<NationalSquadPage />);
    expect(screen.getByText("Full Squad — AFCON 2025")).toBeInTheDocument();
    expect(screen.getByText("André Onana")).toBeInTheDocument();
  });

  it("renders the nationalTeamSquad read model (caps, value, captain, ranking, AFCON history)", async () => {
    mockGraphqlByOperation(graphqlRequest, {
      Teams: { teams: list([
        { id: "nt1", name: "Senegal", isNationalTeam: true },
        { id: "club1", name: "Al Nassr", isNationalTeam: false },
      ]) },
      NationalTeamSquad: (vars) => ({ nationalTeamSquad: {
        teamId: vars.teamId,
        teamName: "Senegal",
        fifaRanking: 18,
        coach: { coachId: "c1", name: "Pape Thiaw", nationality: "Senegal", assistantName: null },
        goalkeepers: [squadPlayer({ playerId: "p1", name: "Édouard Mendy", shirtNumber: 16, position: "GK", caps: 50, marketValue: 3_000_000 })],
        defenders: [],
        midfielders: [],
        forwards: [squadPlayer({ playerId: "p2", name: "Sadio Mané", shirtNumber: 10, position: "FW", clubTeamId: "club1", caps: 110, marketValue: 12_500_000, isCaptain: true })],
        afconHistory: [{ title: "Champions", year: 2021 }],
      } }),
    });
    render(<NationalSquadPage />);
    expect(await screen.findByText("Senegal")).toBeInTheDocument();
    expect(screen.getByText("Head coach: Pape Thiaw (Senegal)")).toBeInTheDocument();
    expect(screen.getAllByText(/Sadio Mané/).length).toBeGreaterThan(0);
    expect(screen.getByText("Al Nassr")).toBeInTheDocument();
    expect(screen.getByText("€12.5M")).toBeInTheDocument();
    expect(screen.getByText("€15.5M")).toBeInTheDocument();
    expect(screen.getByText("#18")).toBeInTheDocument();
    expect(screen.getByText("Champions")).toBeInTheDocument();
    expect(screen.queryByText("André Onana")).not.toBeInTheDocument();
  });
});
