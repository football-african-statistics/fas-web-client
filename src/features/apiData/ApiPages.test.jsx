import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { Routes, Route } from "react-router-dom";
import { render, screen, within, userEvent, chName } from "../../test/test-utils";
import CountryClubPage from "../country/pages/CountryClubPage";
import CountryMatchPage from "../country/pages/CountryMatchPage";
import ClubCoachPage from "../coaching/pages/ClubCoachPage";
import { putApiCountry, resetApiRegistry } from "./data/apiRegistry";
import { buildApiCountry } from "./data/convert";

/*
 * Páginas del menú principal con datos de la API (ya cargados en el registro):
 * se pintan con los mismos componentes que los datos estáticos.
 */

const HOME = { id: "h", name: "Enyimba FC" };
const AWAY = { id: "a", name: "Kano Lions FC" };
const player = (id, first, last, position, n, value) => ({ id, firstName: first, lastName: last, position, nationality: "NGA", shirtNumber: n, marketValue: value });

const NIGERIA = () => buildApiCountry({
  iso: "NG",
  competitions: [{ id: "c1", name: "API Premier League", competitionType: "LEAGUE", divisionLevel: 1, seasonId: "s" }],
  stages: [{ id: "st1", competitionId: "c1", stageType: "ROUND_ROBIN", sortOrder: 1 }],
  seasons: [{ id: "s", name: "Season 2026" }],
  matchesByCompetition: { c1: [{ id: "m1", status: "FINISHED", kickOff: "2026-02-01T13:00:00Z", homeScore: 2, awayScore: 1, attendance: 9000, homeTeam: HOME, awayTeam: AWAY }] },
  standingsByStage: { st1: [
    { position: 1, played: 1, won: 1, drawn: 0, lost: 0, goalsFor: 2, goalsAgainst: 1, goalDifference: 1, points: 3, team: HOME },
    { position: 2, played: 1, won: 0, drawn: 0, lost: 1, goalsFor: 1, goalsAgainst: 2, goalDifference: -1, points: 0, team: AWAY },
  ] },
  playersByTeam: {
    h: [player("p1", "Yaw", "Mensah", "GOALKEEPER", 1, 2000000), player("p2", "Ola", "Sowe", "FORWARD", 9, 5200000)],
    a: [player("p3", "Riyad", "Musa", "FORWARD", 10, 900000)],
  },
  coaches: [{ id: "co", firstName: "Finidi", lastName: "George", nationality: "Nigeria", licenseType: "CAF A", currentTeamId: "h" }],
  events: [
    { matchId: "m1", eventType: "GOAL", minute: 12, playerId: "p2", teamId: "h" },
    { matchId: "m1", eventType: "GOAL", minute: 40, playerId: "p2", teamId: "h" },
    { matchId: "m1", eventType: "GOAL", minute: 77, playerId: "p3", teamId: "a" },
  ],
});

const renderAt = (route) => render(
  <Routes>
    <Route path="/country/:slug/club/:club" element={<CountryClubPage />} />
    <Route path="/country/:slug/club/:club/match/:matchId" element={<CountryMatchPage />} />
    <Route path="/coaches/:iso/:club" element={<ClubCoachPage />} />
  </Routes>,
  { route },
);

beforeEach(() => {
  vi.stubEnv("VITE_API_DATA", "on");
  // La red no responde: todo sale del registro ya cargado.
  vi.stubGlobal("fetch", vi.fn(() => Promise.resolve({ ok: false, status: 500, json: () => Promise.resolve({}) })));
  putApiCountry("NG", NIGERIA());
});
afterEach(() => {
  resetApiRegistry();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("API club in the new design", () => {
  it("shows the club header from its API matches and its real squad and market values", async () => {
    renderAt("/country/nigeria/club/enyimba-fc");
    const hero = document.querySelector(".ch-hero");
    expect(within(hero).getByText("API Premier League")).toHaveAttribute("href", "/country/nigeria/league/api-c1");
    // 1 partido jugado (2–1)
    expect(within(hero).getByText("2 - 1", { exact: false })).toBeInTheDocument();

    await userEvent.click(screen.getByRole("tab", { name: /Squad/ }));
    expect(await screen.findByText("Ola Sowe")).toBeInTheDocument();
    expect(screen.getByText("Yaw Mensah")).toBeInTheDocument();
    // Valor de la plantilla: suma de los marketValue reales (2M + 5.2M).
    expect(screen.getByText("€7.2M")).toBeInTheDocument();
  });

  it("shows the API match with its real goals and attendance", async () => {
    renderAt("/country/nigeria/club/enyimba-fc/match/api-m1");
    expect((await screen.findAllByText("2 – 1")).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Ola Sowe/).length).toBe(2);
    expect(screen.getAllByText(/Riyad Musa/).length).toBe(1);
    expect(screen.getByText(/9,000/)).toBeInTheDocument();
  });

  it("shows the API coach in the club coach page design", async () => {
    renderAt("/coaches/ng/enyimba-fc");
    expect(await screen.findByText(chName("Finidi George"))).toBeInTheDocument();
    expect(screen.getAllByText("CAF A").length).toBeGreaterThan(0);
  });
});
