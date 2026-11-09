import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { Routes, Route } from "react-router-dom";
import { render, screen, within, userEvent } from "../../../test/test-utils";
import CountryLeaguePage from "../pages/CountryLeaguePage";
import CountryLeagueSectionPage from "../pages/CountryLeagueSectionPage";
import MATCHES from "../data/matches.json";
import STANDINGS from "../data/standings.json";
import { resultsOf, fixturesOf, scorersFor } from "../hooks/useLeagueMatches";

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
    <Route path="/country/:slug/league/:league/:section" element={<CountryLeagueSectionPage />} />
  </Routes>,
  { route },
);
const cardOf = (title) => screen.getByText(new RegExp(title), { selector: ".card-title" }).closest(".card");

describe("matches dataset", () => {
  it("has consistent matches and computed scorers", () => {
    for (const [iso, v] of Object.entries(MATCHES)) {
      expect(v.source.url).toMatch(/^https:\/\/www\.espn\.com\//);
      for (const m of v.matches) {
        expect(["FT", "NS", "PST", "LIVE", "CANC", "ABD"], `${iso} ${m.id}`).toContain(m.status);
        if (m.status === "FT") {
          expect(Number.isInteger(m.home.score) && Number.isInteger(m.away.score)).toBe(true);
          if (m.goals) expect(m.goals.length).toBe(m.home.score + m.away.score);
        }
      }
      if (v.scorers) {
        const goals = v.matches.flatMap((m) => m.goals ?? []).filter((g) => !g.og && g.player).length;
        expect(v.scorers.reduce((n, s) => n + s.goals, 0)).toBe(goals);
      }
    }
  });
});

describe("League view tabs", () => {
  it("opens on the teams tab, keeps the leaders beside every tab and switches tabs", async () => {
    const user = userEvent.setup();
    const za = MATCHES.ZA;
    const scorers = scorersFor(STANDINGS.ZA, za);
    renderAt(`/country/south-africa/league/${za.league}`);
    expect(screen.getByRole("tab", { name: /Teams by league/ })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByText(/Teams by league/, { selector: ".card-title" })).toBeInTheDocument();
    expect(screen.queryByText(/Upcoming matches/, { selector: ".card-title" })).not.toBeInTheDocument();
    expect(await within(cardOf("Top scorers")).findByText(scorers.rows[0].player)).toBeInTheDocument();
    expect(within(cardOf("Top scorers")).getByText(/View all/).closest("a")).toHaveAttribute("href", `/country/south-africa/league/${za.league}/scorers`);

    await user.click(screen.getByRole("tab", { name: /Standings/ }));
    expect(screen.queryByText(/Teams by league/, { selector: ".card-title" })).not.toBeInTheDocument();
    expect(cardOf("Top scorers")).toBeInTheDocument();

    await user.click(screen.getByRole("tab", { name: /Upcoming matches/ }));
    const next = fixturesOf(za)[0];
    expect(within(cardOf("Upcoming matches")).getAllByText(next.home.team).length).toBeGreaterThan(0);

    await user.click(screen.getByRole("tab", { name: /Recent activity/ }));
    const last = resultsOf(za)[0];
    const recent = cardOf("Recent activity");
    expect(within(recent).getAllByText(`${last.home.score} – ${last.away.score}`).length).toBeGreaterThan(0);
    expect(within(recent).getByText(/View all/).closest("a")).toHaveAttribute("href", `/country/south-africa/league/${za.league}/results`);
    expect(within(recent).queryByText("Demo data")).not.toBeInTheDocument();
  });

  it("opens the tab given in the URL", () => {
    renderAt(`/country/south-africa/league/${MATCHES.ZA.league}?tab=results`);
    expect(screen.getByRole("tab", { name: /Recent activity/ })).toHaveAttribute("aria-selected", "true");
  });

  it("shows pending messages when there is no public source", () => {
    renderAt("/country/cameroon/league/cm-d1?tab=fixtures");
    expect(screen.getByText(/no public source publishes this league's fixtures/)).toBeInTheDocument();
    renderAt("/country/cameroon/league/cm-d1?tab=results");
    expect(screen.getByText(/no public source publishes this league's results/)).toBeInTheDocument();
  });

  it("says when a league has no published table", () => {
    renderAt("/country/eritrea/league/er-d1?tab=standings");
    expect(screen.getByText(/no public source publishes this league's table/)).toBeInTheDocument();
  });
});

describe("CountryLeagueSectionPage", () => {
  it("lists every result by day and filters by team", async () => {
    const user = userEvent.setup();
    const za = MATCHES.ZA;
    const results = resultsOf(za);
    renderAt(`/country/south-africa/league/${za.league}/results`);
    expect(await screen.findByText(`${results.length} matches`)).toBeInTheDocument();
    const team = results[0].home.team;
    await user.selectOptions(screen.getByLabelText("Team"), team);
    const mine = results.filter((m) => m.home.team === team || m.away.team === team);
    expect(screen.getByText(`${mine.length} matches`)).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Recent activity" })).toHaveAttribute("aria-selected", "true");
  });

  it("shows the full scorers table", async () => {
    const za = MATCHES.ZA;
    const scorers = scorersFor(STANDINGS.ZA, za);
    renderAt(`/country/south-africa/league/${za.league}/scorers`);
    const last = scorers.rows.at(-1);
    expect((await screen.findAllByText(last.player)).length).toBeGreaterThan(0);
  });
});
