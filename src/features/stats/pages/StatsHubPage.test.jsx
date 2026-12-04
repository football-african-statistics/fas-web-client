import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { Routes, Route } from "react-router-dom";
import { render, screen, userEvent } from "../../../test/test-utils";
import StatsHubPage from "./StatsHubPage";
import { putApiCountry, resetApiRegistry } from "../../apiData/data/apiRegistry";
import { buildApiCountry } from "../../apiData/data/convert";

/*
 * /stats: goleadores, asistentes y minutos de la liga elegida con el mismo
 * bloque que las páginas de liga (LeagueLeaders).
 */

const renderAt = (route = "/stats") => render(<Routes><Route path="/stats" element={<StatsHubPage />} /></Routes>, { route });

beforeEach(() => {
  vi.stubGlobal("fetch", vi.fn(() => Promise.resolve({ ok: false, status: 500, json: () => Promise.resolve({}) })));
});
afterEach(() => {
  resetApiRegistry();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("StatsHubPage", () => {
  it("shows the leaders of a league with ESPN data by default, in the league-page block", async () => {
    renderAt();
    expect(await screen.findByText(/Top scorers/)).toBeInTheDocument();
    expect(screen.getByText(/Top assists/)).toBeInTheDocument();
    expect(screen.getByText(/Most minutes/)).toBeInTheDocument();
    // La primera liga con partidos de ESPN (Sudáfrica).
    expect(screen.getByRole("combobox")).toHaveValue("ZA|za-d1");
  }, 30000);

  it("lets you pick any country's league from the selector", async () => {
    renderAt();
    await screen.findByText(/Top scorers/);
    await userEvent.selectOptions(screen.getByRole("combobox"), "EG|eg-d1");
    expect(screen.getByRole("combobox")).toHaveValue("EG|eg-d1");
    expect(await screen.findByText(/Top scorers/)).toBeInTheDocument();
  }, 30000);

  it("defaults to the API league and counts its leaders from the API matches", async () => {
    vi.stubEnv("VITE_API_DATA", "on");
    putApiCountry("NG", buildApiCountry({
      iso: "NG",
      competitions: [{ id: "c1", name: "API League", competitionType: "LEAGUE", divisionLevel: 1, seasonId: "s" }],
      stages: [], seasons: [{ id: "s", name: "Season 2026" }],
      matchesByCompetition: { c1: [{ id: "m1", status: "FINISHED", kickOff: "2026-02-01T13:00:00Z", homeScore: 1, awayScore: 0, homeTeam: { id: "h", name: "API FC" }, awayTeam: { id: "a", name: "Other FC" } }] },
      standingsByStage: {},
      playersByTeam: { h: [{ id: "p1", firstName: "Riyad", lastName: "Musa", position: "FORWARD", nationality: "NGA", shirtNumber: 9 }] },
      events: [{ matchId: "m1", eventType: "GOAL", minute: 10, playerId: "p1", teamId: "h" }],
    }));
    fetch.mockImplementation((_, init) => {
      const { query } = JSON.parse(init.body);
      if (query.includes("ApiAllCompetitions")) return Promise.resolve({ ok: true, json: () => Promise.resolve({ data: { competitions: { items: [{ id: "c1", countryCode: "NG" }] } } }) });
      return Promise.resolve({ ok: false, status: 500, json: () => Promise.resolve({}) });
    });
    renderAt();
    expect((await screen.findAllByText("Riyad Musa")).length).toBeGreaterThan(0);
    expect(screen.getByRole("combobox")).toHaveValue("NG|api-c1");
  }, 30000);
});
