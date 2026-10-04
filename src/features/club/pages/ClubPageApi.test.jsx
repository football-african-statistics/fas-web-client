import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, userEvent, waitFor } from "../../../test/test-utils";
import { mockGraphqlByOperation, list } from "../../../test/graphqlMock";

vi.mock("../../../lib/graphqlClient", async (orig) => ({
  ...(await orig()),
  graphqlRequest: vi.fn(),
}));
import { graphqlRequest } from "../../../lib/graphqlClient";
import ClubPage from "./ClubPage";

const API = {
  Teams: { teams: list([
    { id: "eny", name: "Enyimba FC", federationId: "nff", isNationalTeam: false, teamGender: "MASCULINE" },
    { id: "kano", name: "Kano Lions FC", federationId: "nff", isNationalTeam: false, teamGender: "MASCULINE" },
    { id: "nga", name: "Nigeria", federationId: "nff", isNationalTeam: true, teamGender: "MASCULINE" },
  ]) },
  Players: { players: list([
    { id: "p1", firstName: "Chidi", lastName: "Okafor", position: "FORWARD", shirtNumber: 9, teamId: "eny", nationality: "NGA", marketValue: 1500000, dateOfBirth: "2000-01-01", isCaptain: true },
    { id: "p2", firstName: "Musa", lastName: "Bello", position: "GOALKEEPER", shirtNumber: 1, teamId: "eny", nationality: "NGA", marketValue: 500000, dateOfBirth: "1996-01-01" },
  ]) },
  Federations: { federations: list([{ id: "nff", name: "Nigeria Football Federation" }]) },
  Coaches: { coaches: list([{ id: "c1", firstName: "Finidi", lastName: "George", currentTeamId: "eny" }]) },
  Matches: { matches: list([
    { id: "m1", fixtureId: "f1", homeTeamId: "eny", awayTeamId: "kano", homeScore: 2, awayScore: 0, status: "FINISHED", kickOff: "2026-05-03T18:00:00Z" },
  ]) },
  Fixtures: { fixtures: list([{ id: "f1", stageId: "st1" }]) },
  Stages: { stages: list([{ id: "st1", competitionId: "npfl", name: "Regular Season", stageType: "ROUND_ROBIN" }]) },
  Competitions: { competitions: list([{ id: "npfl", name: "Nigeria Premier Football League" }]) },
  Standings: { standings: [{ teamId: "eny", position: 2, points: 23, won: 7, drawn: 2, lost: 5 }] },
  TeamForm: { teamForm: { teamId: "eny", form: "WWL", results: [] } },
};

describe("ClubPage (API)", () => {
  beforeEach(() => {
    graphqlRequest.mockReset();
    mockGraphqlByOperation(graphqlRequest, API);
  });

  it("lists real clubs (no national teams) with squad size and value", async () => {
    render(<ClubPage />, { route: "/club" });
    expect(await screen.findByText("Clubs Directory", { exact: false })).toBeInTheDocument();
    expect(screen.getByText("Enyimba FC")).toBeInTheDocument();
    expect(screen.getByText("Kano Lions FC")).toBeInTheDocument();
    expect(screen.queryByText("Nigeria")).not.toBeInTheDocument();
    expect(await screen.findByText("2 players")).toBeInTheDocument();
    expect(screen.getByText("€2M")).toBeInTheDocument();
  });

  it("shows the real club profile: competition, standing, form, coach and squad", async () => {
    render(<ClubPage />, { route: "/club?team=eny" });
    expect(await screen.findByText("Enyimba FC")).toBeInTheDocument();
    expect(await screen.findByText("#2 · 23 pts")).toBeInTheDocument();
    expect(screen.getByText("7-2-5")).toBeInTheDocument();
    await waitFor(() => {
      const pills = [...document.querySelectorAll(".clu-meta .fp")].map((n) => n.textContent);
      expect(pills).toEqual(["L", "W", "W"]);
    });
    expect(screen.getAllByText("Nigeria Premier Football League").length).toBeGreaterThan(0);
    expect(screen.getByText("Finidi George")).toBeInTheDocument();
    expect(screen.getByText("Chidi Okafor (C)")).toBeInTheDocument();
    expect(screen.getByText("Musa Bello")).toBeInTheDocument();
  });

  it("shows stadium and identity as demo data while the API lacks those fields", async () => {
    render(<ClubPage />, { route: "/club?team=eny" });
    expect(await screen.findByText("Enyimba FC")).toBeInTheDocument();
    const card = screen.getByText("Stadium & identity").closest(".card");
    expect(card).toHaveTextContent("Demo data");
    expect(card).toHaveTextContent("Stade Ahmadou Ahidjo");
    // Los datos de ejemplo no se mezclan con la ficha real.
    expect((await screen.findByText("Finidi George")).closest(".card")).not.toHaveTextContent("Demo data");
  });

  it("links back to the directory", async () => {
    render(<ClubPage />, { route: "/club?team=eny" });
    await userEvent.click(await screen.findByRole("link", { name: /All clubs/ }));
    expect(await screen.findByText("Kano Lions FC")).toBeInTheDocument();
  });
});
