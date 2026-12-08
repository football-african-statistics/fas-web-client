/**
 * Páginas públicas con datos reales de la API: portada (cifras y competiciones
 * activas), copas nacionales en LeaguePage y balance real del entrenador.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { Routes, Route } from "react-router-dom";
import { render, screen, userEvent } from "../../test/test-utils";
import { mockGraphqlByOperation, list } from "../../test/graphqlMock";

vi.mock("../../lib/graphqlClient", async (orig) => ({
  ...(await orig()),
  graphqlRequest: vi.fn(),
}));
import { graphqlRequest } from "../../lib/graphqlClient";
import StatsCard from "../sidebar/components/StatsCard";
import LiveCompetitions from "../sidebar/components/LiveCompetitions";
import LeaguePage from "../league/pages/LeaguePage";
import CoachPage from "../coach/pages/CoachPage";
import { competitionPath } from "../competitions/utils/competitionHelpers";

const meta = (total) => ({ total, page: 1, limit: 1, totalPages: total, hasNextPage: false, hasPreviousPage: false });

const COMPETITIONS = [
  { id: "afcon", name: "Africa Cup of Nations 2026", code: "AFCON-2026", competitionType: "CUP", countryCode: null, isActive: true },
  { id: "cup", name: "Nigeria FA Cup 2026", code: "NFACUP-2026", competitionType: "CUP", countryCode: "NG", isActive: true },
  { id: "npfl", name: "NPFL", code: "NPFL-2026", competitionType: "LEAGUE", countryCode: "NG", isActive: true },
  { id: "old", name: "Old League", code: "OLD", competitionType: "LEAGUE", isActive: false },
];

describe("competitionPath", () => {
  it("uses the dedicated page for known families and /league/:id otherwise", () => {
    expect(competitionPath(COMPETITIONS[0])).toBe("/international/afcon");
    expect(competitionPath({ id: "x", code: "CAF-CL-2026" })).toBe("/international/caf-cl");
    expect(competitionPath(COMPETITIONS[1])).toBe("/league/cup");
    expect(competitionPath(COMPETITIONS[2])).toBe("/league/npfl");
  });
});

describe("home sidebar with API data", () => {
  beforeEach(() => {
    graphqlRequest.mockReset();
    mockGraphqlByOperation(graphqlRequest, {
      Teams: { teams: { items: [{ id: "t1", isNationalTeam: false }, { id: "t2", isNationalTeam: false }], meta: meta(714) } },
      Players: { players: { items: [{ id: "p1" }], meta: meta(93) } },
      Competitions: { competitions: { items: COMPETITIONS, meta: meta(4) } },
      Countries: { countries: { items: [{ id: "country-1" }], meta: meta(54) } },
    });
  });

  it("StatsCard shows real club, player, competition and country totals", async () => {
    render(<StatsCard />);
    expect(await screen.findByText("93")).toBeInTheDocument();
    expect(screen.getByText("714")).toBeInTheDocument();
    expect(screen.getByText("4")).toBeInTheDocument();
    expect(screen.getByText("54")).toBeInTheDocument();
    expect(screen.queryByText("48K+")).not.toBeInTheDocument();
  });

  it("LiveCompetitions lists only active competitions, linked to their pages", async () => {
    render(
      <Routes>
        <Route path="/" element={<LiveCompetitions />} />
        <Route path="/international/afcon" element={<div>AFCON page</div>} />
      </Routes>,
    );
    expect(await screen.findByText("Nigeria FA Cup 2026")).toBeInTheDocument();
    expect(screen.getByText("NG · CUP")).toBeInTheDocument();
    expect(screen.queryByText("Old League")).not.toBeInTheDocument();
    await userEvent.click(screen.getByText("Africa Cup of Nations 2026"));
    expect(await screen.findByText("AFCON page")).toBeInTheDocument();
  });
});

describe("LeaguePage for a national cup", () => {
  it("renders the cup stages and real scorers instead of the demo league", async () => {
    graphqlRequest.mockReset();
    mockGraphqlByOperation(graphqlRequest, {
      Competition: { competition: COMPETITIONS[1] },
      Stages: { stages: list([{ id: "ko", competitionId: "cup", name: "Knockout", stageType: "KNOCKOUT", sortOrder: 1 }]) },
      Teams: { teams: list([{ id: "t1", name: "Enyimba FC" }]) },
      Players: { players: list([{ id: "p1", firstName: "Kelechi", lastName: "Iheanacho" }]) },
      TopScorers: { topScorers: [{ position: 1, playerId: "p1", teamId: "t1", goals: 2 }] },
    });
    render(<Routes><Route path="/league/:competitionId" element={<LeaguePage />} /></Routes>, { route: "/league/cup" });
    expect((await screen.findAllByText("Nigeria FA Cup 2026")).length).toBeGreaterThan(0);
    expect(await screen.findByText("Kelechi Iheanacho")).toBeInTheDocument();
    expect(screen.queryByText("MTN Elite One — 2024/25")).not.toBeInTheDocument();
  });
});

describe("CoachPage with API data", () => {
  it("computes the record and win rate from the current team's finished matches", async () => {
    graphqlRequest.mockReset();
    mockGraphqlByOperation(graphqlRequest, {
      Coaches: { coaches: list([{ id: "c1", firstName: "Finidi", lastName: "George", currentTeamId: "t1", licenseType: "CAF A", languages: [] }]) },
      Teams: { teams: list([{ id: "t1", name: "Enyimba FC" }, { id: "t2", name: "Kano Lions FC" }]) },
      Matches: { matches: list([
        { id: "m1", homeTeamId: "t1", awayTeamId: "t2", homeScore: 2, awayScore: 0, status: "FINISHED" },
        { id: "m2", homeTeamId: "t2", awayTeamId: "t1", homeScore: 1, awayScore: 0, status: "FINISHED" },
        { id: "m3", homeTeamId: "t1", awayTeamId: "t2", homeScore: 1, awayScore: 1, status: "FINISHED" },
        { id: "m4", homeTeamId: "t1", awayTeamId: "t2", status: "SCHEDULED" },
      ]) },
      CoachHistories: { coachHistories: list([{ id: "h1", coachId: "c1", teamName: "Rivers United", role: "Head coach", startYear: 2021, endYear: 2023 }]) },
    });
    render(<CoachPage />);
    expect(await screen.findByText("33%")).toBeInTheDocument();
    expect(screen.getByText("3 matches with Enyimba FC")).toBeInTheDocument();
    expect(screen.getByText("Rivers United")).toBeInTheDocument();
    expect(screen.queryByText("62%")).not.toBeInTheDocument();
  });
});
