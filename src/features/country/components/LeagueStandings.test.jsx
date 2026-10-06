import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { Routes, Route } from "react-router-dom";
import { render, screen, within, userEvent } from "../../../test/test-utils";
import CountryLeaguePage from "../pages/CountryLeaguePage";
import LeaguesDirectoryPage from "../../league/pages/LeaguesDirectoryPage";
import STANDINGS from "../data/standings.json";
import INDEX from "../data/standingsIndex.json";
import { COUNTRY_LEAGUES } from "../data/countryLeagues";

beforeEach(() => {
  vi.stubGlobal("fetch", vi.fn(() => Promise.resolve({ ok: false, status: 500, json: () => Promise.resolve({}) })));
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

const renderAt = (route) => render(
  <Routes>
    <Route path="/country/:slug/league/:league" element={<CountryLeaguePage />} />
    <Route path="/leagues" element={<LeaguesDirectoryPage />} />
  </Routes>,
  { route },
);

describe("standings dataset", () => {
  it("has consistent rows for the top flight of each country", () => {
    expect(Object.keys(STANDINGS).length).toBeGreaterThanOrEqual(30);
    for (const [iso, v] of Object.entries(STANDINGS)) {
      expect(COUNTRY_LEAGUES[iso].leagues.find((l) => l.tier === 1).id).toBe(v.league);
      expect(INDEX[iso].seasons).toEqual(v.seasons.map((s) => s.season));
      for (const s of v.seasons) {
        expect(s.url).toMatch(/^https:\/\/en\.wikipedia\.org\/wiki\//);
        for (const tb of s.tables) {
          expect(tb.rows.length, `${iso} ${s.season} ${tb.name}`).toBeGreaterThanOrEqual(3);
          for (const r of tb.rows) {
            expect(r.team).not.toMatch(/[[\]{}|]|^TBD$/);
            expect(r.pld).toBeGreaterThanOrEqual(0);
            if (r.w != null && r.d != null && r.l != null) expect(r.w + r.d + r.l, `${iso} ${r.team}`).toBe(r.pld);
            if (r.form) r.form.forEach((f) => expect(["W", "D", "L"]).toContain(f));
          }
        }
      }
    }
  });
});

describe("LeagueStandings on the league view", () => {
  it("shows the real table with every column, zones and club links", async () => {
    const eg = STANDINGS.EG.seasons[0];
    const first = eg.tables[0].rows[0];
    renderAt(`/country/egypt/league/${STANDINGS.EG.league}?tab=standings`);
    const card = (await screen.findByText(first.team, { selector: "table *" })).closest(".card");
    expect(within(card).getByText("📊 Standings")).toBeInTheDocument();
    ["P", "W", "D", "L", "GF", "GA", "GD", "Pts"].forEach((h) => expect(within(card).getAllByRole("columnheader", { name: h }).length).toBeGreaterThan(0));
    const row = within(card).getAllByText(first.team, { selector: "table *" })[0].closest("tr");
    expect(row).toHaveTextContent(String(first.pts));
    if (first.club) expect(within(row).getByRole("link")).toHaveAttribute("href", expect.stringMatching(/^\/country\/egypt\/club\//));
    if (first.note) expect(within(card).getAllByText(first.note).length).toBeGreaterThan(0);
    expect(within(card).getByRole("tab", { name: `Season ${eg.season}` })).toHaveAttribute("aria-selected", "true");
  });

  it("switches to the previous season when the current one has just started", async () => {
    const user = userEvent.setup();
    const [, prev] = STANDINGS.EG.seasons;
    if (!prev) return;
    renderAt(`/country/egypt/league/${STANDINGS.EG.league}?tab=standings`);
    await user.click(await screen.findByRole("tab", { name: `Season ${prev.season}` }));
    expect(screen.getAllByText(prev.tables[0].rows[0].team, { selector: "table *" }).length).toBeGreaterThan(0);
  });
});

describe("LeaguesDirectoryPage standings column", () => {
  it("links each country with standings to its league view", () => {
    renderAt("/leagues");
    const table = screen.getByText(/National leagues/).closest(".card");
    const row = within(table).getByText("Egypt").closest("tr");
    expect(within(row).getByText(/View standings/).closest("a")).toHaveAttribute("href", `/country/egypt/league/${INDEX.EG.league}?tab=standings`);
  });
});
