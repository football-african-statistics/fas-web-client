import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { Routes, Route } from "react-router-dom";
import { render, screen, userEvent, within } from "../../../test/test-utils";
import MatchesPage from "./MatchesPage";
import { putApiCountry, resetApiRegistry } from "../../apiData/data/apiRegistry";
import { buildApiCountry } from "../../apiData/data/convert";

/*
 * /matches: una tarjeta por competición (ESPN + API) con las filas de las
 * páginas de liga. La API se simula con el registro ya cargado.
 */

const renderPage = () => render(<Routes><Route path="/matches" element={<MatchesPage />} /></Routes>, { route: "/matches" });

beforeEach(() => {
  vi.stubGlobal("fetch", vi.fn(() => Promise.resolve({ ok: false, status: 500, json: () => Promise.resolve({}) })));
});
afterEach(() => {
  resetApiRegistry();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("MatchesPage", () => {
  it("shows the latest results of the leagues ESPN publishes, each linked to its league and match summary", async () => {
    renderPage();
    const card = (await screen.findByText(/Betway Premiership/i, {}, { timeout: 15000 })).closest(".card");
    expect(within(card).getByRole("link", { name: /Betway Premiership/i })).toHaveAttribute("href", "/country/south-africa/league/za-d1");
    expect(within(card).getAllByRole("link", { name: /Summary/ })[0].getAttribute("href")).toMatch(/^\/country\/south-africa\/club\/[^/]+\/match\//);
  }, 30000);

  it("adds the API competitions (leagues and cups) next to the static ones", async () => {
    vi.stubEnv("VITE_API_DATA", "on");
    // Registro ya cargado y la lista de países de la API (Nigeria).
    putApiCountry("NG", buildApiCountry({
      iso: "NG",
      competitions: [{ id: "cup", name: "API Cup", competitionType: "CUP", divisionLevel: 1, seasonId: "s" }],
      stages: [], seasons: [{ id: "s", name: "Season 2026" }],
      matchesByCompetition: { cup: [{ id: "m1", status: "FINISHED", kickOff: "2026-12-01T13:00:00Z", homeScore: 3, awayScore: 1, homeTeam: { id: "h", name: "API Home FC" }, awayTeam: { id: "a", name: "API Away FC" } }] },
      standingsByStage: {}, playersByTeam: {},
    }));
    fetch.mockImplementation((_, init) => {
      const { query } = JSON.parse(init.body);
      if (query.includes("ApiAllCompetitions")) return Promise.resolve({ ok: true, json: () => Promise.resolve({ data: { competitions: { items: [{ id: "cup", countryCode: "NG" }] } } }) });
      return Promise.resolve({ ok: false, status: 500, json: () => Promise.resolve({}) });
    });
    renderPage();
    const card = (await screen.findByText("API Cup", {}, { timeout: 15000 })).closest(".card");
    expect(within(card).getByText("Cup")).toBeInTheDocument();
    expect(within(card).getByText("API Home FC")).toBeInTheDocument();
    expect(within(card).getByRole("link", { name: /Summary/ })).toHaveAttribute("href", "/country/nigeria/club/api-home-fc/match/api-m1");
  }, 30000);

  it("switches to the upcoming fixtures", async () => {
    renderPage();
    await screen.findByText(/Betway Premiership/i, {}, { timeout: 15000 });
    await userEvent.click(screen.getByRole("tab", { name: /Upcoming/ }));
    expect(screen.getByRole("tab", { name: /Upcoming/ })).toHaveAttribute("aria-selected", "true");
    expect(await screen.findByText(/Betway Premiership/i)).toBeInTheDocument();
  }, 30000);
});
