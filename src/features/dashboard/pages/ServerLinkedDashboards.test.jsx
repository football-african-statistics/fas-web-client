/**
 * Paneles con la ficha vinculada en el servidor (myPlayer / myReferee / myTeams /
 * myCoach): con sesión de la API, la ficha que el admin vinculó a la cuenta
 * manda sobre el vínculo local y sobre los datos de demostración.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen } from "../../../test/test-utils";
import { mockGraphqlByOperation, list } from "../../../test/graphqlMock";

vi.mock("../../../lib/graphqlClient", async (orig) => ({
  ...(await orig()),
  graphqlRequest: vi.fn(),
}));
import { graphqlRequest } from "../../../lib/graphqlClient";
import PlayerDashboard from "./PlayerDashboard";
import RefereeDashboard from "./RefereeDashboard";
import ClubDashboard from "./ClubDashboard";
import CoachDashboard from "./CoachDashboard";
import { authState } from "../../auth/config/authState";
import { setTokens, clearTokens } from "../../../lib/authToken";

const TEAM = { id: "t1", name: "Enyimba FC", federationId: "f1", isNationalTeam: false, teamGender: "MASCULINE", fifaRanking: null };
const PLAYERS = [
  { id: "p1", firstName: "Chidi", lastName: "Okafor", position: "FORWARD", shirtNumber: 9, teamId: "t1", nationality: "Nigeria", isActive: true },
  { id: "p2", firstName: "Other", lastName: "Club", position: "DEFENDER", teamId: "t9" },
];

const API = {
  MyPlayer: { myPlayer: PLAYERS[0] },
  MyReferee: { myReferee: { id: "r1", firstName: "Mustapha", lastName: "Ghorbal", badgeType: "FIFA", isActive: true, nationality: "Algeria", city: "Oran" } },
  MyTeams: { myTeams: [TEAM] },
  MyCoach: { myCoach: { id: "c1", firstName: "Finidi", lastName: "George", licenseType: "CAF A", nationality: "Nigeria", languages: ["en"], currentTeamId: "t1" } },
  Team: { team: TEAM },
  Teams: { teams: list([TEAM]) },
  Players: { players: list(PLAYERS) },
  Federations: { federations: list([{ id: "f1", name: "Nigeria Football Federation" }]) },
};

describe("dashboards with a server-side account link", () => {
  beforeEach(() => {
    graphqlRequest.mockReset();
    mockGraphqlByOperation(graphqlRequest, API);
    setTokens({ idToken: "id", accessToken: "acc" });
  });
  afterEach(() => clearTokens());

  it("PlayerDashboard uses myPlayer and hides the claim prompt and 'Change' link", async () => {
    render(<PlayerDashboard />, { preloadedState: authState("player") });
    expect(await screen.findByText("Chidi Okafor")).toBeInTheDocument();
    expect(screen.queryByText(/haven't linked your real player profile/)).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Change" })).not.toBeInTheDocument();
    const call = graphqlRequest.mock.calls.find((c) => c[0].includes("query MyPlayer"));
    expect(call[2].auth).toBe(true);
  });

  it("RefereeDashboard uses myReferee and does not offer to pick a profile", async () => {
    render(<RefereeDashboard />, { preloadedState: authState("referee") });
    expect(await screen.findByText("Mustapha Ghorbal")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Use as my profile" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Change" })).not.toBeInTheDocument();
  });

  it("ClubDashboard shows the linked team and its real roster (read-only)", async () => {
    render(<ClubDashboard />, { preloadedState: authState("club") });
    expect((await screen.findAllByText("Enyimba FC")).length).toBeGreaterThan(0);
    expect(await screen.findByText("Chidi Okafor")).toBeInTheDocument();
    expect(screen.queryByText("Other Club")).not.toBeInTheDocument();
    expect(await screen.findAllByText("Nigeria Football Federation")).not.toHaveLength(0);
    expect(screen.queryByRole("button", { name: "Add player" })).not.toBeInTheDocument();
  });

  it("CoachDashboard shows the linked coach profile and the squad of their team", async () => {
    render(<CoachDashboard />, { preloadedState: authState("coach") });
    expect(await screen.findByText("Finidi George")).toBeInTheDocument();
    expect(screen.getAllByText("CAF A").length).toBeGreaterThan(0);
    expect(await screen.findByText("Chidi Okafor")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Add player" })).not.toBeInTheDocument();
  });

  it("shows an empty state (no demo data) when the account has no link", async () => {
    mockGraphqlByOperation(graphqlRequest, { ...API, MyTeams: { myTeams: [] } });
    render(<ClubDashboard />, { preloadedState: authState("club") });
    expect(screen.queryByText("Sadio Mané")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Add player" })).not.toBeInTheDocument();
    expect(await screen.findByText(/No club is linked/i)).toBeInTheDocument();
  });
});
