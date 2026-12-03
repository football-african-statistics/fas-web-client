import { describe, it, expect, vi, beforeEach } from "vitest";
import { Routes, Route } from "react-router-dom";
import { render, screen, chName } from "../../../test/test-utils";
import { mockGraphqlByOperation, list } from "../../../test/graphqlMock";

vi.mock("../../../lib/graphqlClient", async (orig) => ({
  ...(await orig()),
  graphqlRequest: vi.fn(),
}));
import { graphqlRequest } from "../../../lib/graphqlClient";
import RefereeDetailPage from "./RefereeDetailPage";
import RefereesDirectoryPage from "./RefereesDirectoryPage";

const REFEREE = {
  id: "r1", firstName: "Amina", lastName: "Bello", federationId: "nff", badgeType: "ELITE",
  isFifaBadge: true, refereeDivision: 1, nationality: "NGA", city: "Abuja", isActive: true, dateOfBirth: "1990-01-01",
};

const API = {
  Referees: { referees: list([REFEREE]) },
  Referee: (vars) => ({ referee: vars.id === "r1" ? REFEREE : null }),
  RefereeMatchHistory: { refereeMatchHistory: [
    { matchId: "m1", role: "REFEREE", homeTeamId: "eny", awayTeamId: "kano", kickOff: "2026-05-03T18:00:00Z", status: "FINISHED", homeScore: 2, awayScore: 1 },
    { matchId: "m2", role: "VAR", homeTeamId: "kano", awayTeamId: "eny", kickOff: "2026-05-10T18:00:00Z", status: "SCHEDULED", homeScore: null, awayScore: null },
  ] },
  RefereeEvaluations: { refereeEvaluations: [
    { id: "e1", refereeId: "r1", overallScore: 8.25, reportNotes: "Solid game", createdAt: "2026-05-04T10:00:00Z" },
  ] },
  RefereeEvaluationSummary: { refereeEvaluationSummary: {
    refereeId: "r1", evaluationsCount: 1, avgGameControl: 8, avgRuleApplication: 9, avgPositioning: 7.5, avgCommunication: 8.5, avgOverall: 8.25,
  } },
  Federations: { federations: list([{ id: "nff", name: "Nigeria Football Federation" }]) },
  Teams: { teams: list([{ id: "eny", name: "Enyimba FC" }, { id: "kano", name: "Kano Pillars" }]) },
};

const renderAt = (route) => render(
  <Routes>
    <Route path="/referees" element={<RefereesDirectoryPage />} />
    <Route path="/referees/:id" element={<RefereeDetailPage />} />
  </Routes>,
  { route },
);

describe("RefereeDetailPage", () => {
  beforeEach(() => {
    graphqlRequest.mockReset();
    mockGraphqlByOperation(graphqlRequest, API);
  });

  it("shows the real referee profile, match history and evaluations", async () => {
    renderAt("/referees/r1");
    expect(await screen.findByText(chName("Amina Bello"))).toBeInTheDocument();
    expect((await screen.findAllByText("Nigeria Football Federation")).length).toBeGreaterThan(0);
    expect(await screen.findByText("Enyimba FC vs Kano Pillars")).toBeInTheDocument();
    expect(screen.getByText("Kano Pillars vs Enyimba FC")).toBeInTheDocument();
    expect(screen.getByText("2–1")).toBeInTheDocument();
    expect(screen.getByText("Enyimba FC vs Kano Pillars").closest("a")).toHaveAttribute("href", "/match/m1");
    expect(await screen.findByText(/Solid game/)).toBeInTheDocument();
    expect(screen.getAllByText("8.3").length).toBeGreaterThan(0);
  });

  it("shows certifications without a demo label", async () => {
    renderAt("/referees/r1");
    expect(await screen.findByText(chName("Amina Bello"))).toBeInTheDocument();
    const card = screen.getByText("Certifications").closest(".card");
    expect(card).not.toHaveTextContent("Demo data");
    expect(screen.getByText("Profile").closest(".card")).not.toHaveTextContent("Demo data");
  });

  it("falls back to the demo referee from the store", async () => {
    mockGraphqlByOperation(graphqlRequest, {});
    renderAt("/referees/st2");
    expect(await screen.findByText(chName("Bamlak Tessema"))).toBeInTheDocument();
    expect(screen.getByText("Match history")).toBeInTheDocument();
  });

  it("says when the referee does not exist", async () => {
    renderAt("/referees/nope");
    expect(await screen.findByText("Referee not found.")).toBeInTheDocument();
  });

  it("links each directory row to the referee page", async () => {
    renderAt("/referees");
    const link = await screen.findByRole("link", { name: "Amina Bello" });
    expect(link).toHaveAttribute("href", "/referees/r1");
  });
});
