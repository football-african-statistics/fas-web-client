import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, userEvent } from "../../../test/test-utils";
import { mockGraphqlByOperation, list } from "../../../test/graphqlMock";

vi.mock("../../../lib/graphqlClient", async (orig) => ({
  ...(await orig()),
  graphqlRequest: vi.fn(),
}));
import { graphqlRequest } from "../../../lib/graphqlClient";
import RefereeDashboard from "./RefereeDashboard";
import { authState } from "../../auth/config/authState";
import { getLinkedRefereeId } from "../../../lib/myRefereeLink";

const REFEREE = { id: "r1", firstName: "Mustapha", lastName: "Ghorbal", badgeType: "FIFA", isFifaBadge: true, isActive: true, refereeDivision: 1, nationality: "Algeria", city: "Oran" };

const API = {
  Referees: { referees: list([REFEREE]) },
  Referee: { referee: REFEREE },
  Teams: { teams: list([{ id: "t1", name: "Wydad AC" }, { id: "t2", name: "Raja CA" }]) },
  RefereeMatchHistory: { refereeMatchHistory: [
    { matchId: "m1", role: "MAIN", homeTeamId: "t1", awayTeamId: "t2", kickOff: "2026-05-18T18:00:00Z", status: "FINISHED", homeScore: 1, awayScore: 0 },
  ] },
  RefereeEvaluations: { refereeEvaluations: [{ id: "e1", overallScore: 8.25, conflictedDecisions: 0, reportNotes: "Solid", createdAt: "2026-05-19T00:00:00Z" }] },
  RefereeEvaluationSummary: { refereeEvaluationSummary: { refereeId: "r1", evaluationsCount: 1, avgOverall: 8.25, avgGameControl: 8, avgRuleApplication: 8, avgPositioning: 9, avgCommunication: 8 } },
};

describe("RefereeDashboard", () => {
  beforeEach(() => {
    graphqlRequest.mockReset();
    mockGraphqlByOperation(graphqlRequest);
  });
  afterEach(() => localStorage.removeItem("fas.myReferee"));

  it("renders the referee header and availability section", () => {
    render(<RefereeDashboard />, { preloadedState: authState("referee") });
    expect(screen.getByRole("heading", { name: "Referee Dashboard" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /Availability/ })).toBeInTheDocument();
  });

  it("exposes availability management for the referee", () => {
    render(<RefereeDashboard />, { preloadedState: authState("referee") });
    expect(screen.getByRole("button", { name: "Set availability" })).toBeInTheDocument();
  });

  it("links the real referee profile and shows API appointments and evaluations", async () => {
    mockGraphqlByOperation(graphqlRequest, API);
    const state = authState("referee");
    render(<RefereeDashboard />, { preloadedState: state });

    await screen.findByRole("option", { name: "Mustapha Ghorbal (Algeria)" });
    await userEvent.selectOptions(screen.getByRole("combobox", { name: "Referee" }), "r1");
    await userEvent.click(screen.getByRole("button", { name: "Use as my profile" }));

    expect(getLinkedRefereeId(state.auth.user.email)).toBe("r1");
    expect(await screen.findByText("Mustapha Ghorbal")).toBeInTheDocument();
    expect(await screen.findByText("Wydad AC vs Raja CA")).toBeInTheDocument();
    expect(screen.getByText("1 - 0")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /Evaluations/ })).toBeInTheDocument();
    expect(screen.getAllByText("8.3").length).toBeGreaterThan(0);
  });
});
