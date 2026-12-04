import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { Routes, Route } from "react-router-dom";
import { render, screen, within, userEvent } from "../../../test/test-utils";
import CountryPage from "./CountryPage";
import CountryLeaguePage from "./CountryLeaguePage";
import { COUNTRY_LEAGUES } from "../data/countryLeagues";
import { AFRICA_COUNTRY_LIST } from "../../map/data/africaCountries";
import { putApiCountry, resetApiRegistry } from "../../apiData/data/apiRegistry";
import { buildApiCountry } from "../../apiData/data/convert";

// CountryPage resolves the slug through `continentMap` (GraphQL). Force that
// request to fail so the component exercises its local 54-country fallback and
// never touches the network during tests.
beforeEach(() => {
  vi.stubGlobal(
    "fetch",
    vi.fn(() => Promise.resolve({ ok: false, status: 500, json: () => Promise.resolve({}) })),
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  resetApiRegistry();
  vi.clearAllMocks();
});

const renderAt = (route) =>
  render(
    <Routes>
      <Route path="/country" element={<CountryPage />} />
      <Route path="/country/:slug" element={<CountryPage />} />
      <Route path="/country/:slug/league/:league" element={<CountryLeaguePage />} />
    </Routes>,
    { route },
  );

describe("CountryPage", () => {
  it("renders the Cameroon demo content on the plain /country route", () => {
    renderAt("/country");
    expect(screen.getByText("Cameroon")).toBeInTheDocument();
    expect(screen.getByText("Elite One Clubs")).toBeInTheDocument();
    expect(screen.getByText("CMR")).toBeInTheDocument();
  });

  it("renders the country matching the :slug (name + ISO)", () => {
    renderAt("/country/south-africa");
    expect(screen.getByText("South Africa")).toBeInTheDocument();
    expect(screen.getByText("ZA")).toBeInTheDocument();
  });

  it("shows the national team's real record in the hero (no fixed demo facts)", () => {
    renderAt("/country/algeria");
    // nationalTeams.json: Algeria, Champions (1990, 2019), 5 World Cups, FIFA #29.
    expect(screen.getByText("AFCON titles: 2")).toBeInTheDocument();
    expect(screen.getByText("World Cup appearances: 5")).toBeInTheDocument();
    expect(screen.getByText("FIFA ranking: #29")).toBeInTheDocument();
    expect(screen.queryByText("5× AFCON Winners")).not.toBeInTheDocument();
    expect(screen.queryByText("FIFA Member Since")).not.toBeInTheDocument();
    expect(screen.getByText("First international match")).toBeInTheDocument();
    expect(screen.getByText("1963")).toBeInTheDocument();
    expect(screen.getByText("UNAF · CAF")).toBeInTheDocument();
  });

  it("resolves a different slug to a different country", () => {
    renderAt("/country/egypt");
    expect(screen.getByText("Egypt")).toBeInTheDocument();
    expect(screen.getByText("EG")).toBeInTheDocument();
  });

  it("adds the API leagues after the static ones, linking to their /country league page", async () => {
    // Datos de la API ya cargados en el registro (lo que hace useApiCountry).
    vi.stubEnv("VITE_API_DATA", "on");
    putApiCountry("MA", buildApiCountry({
      iso: "MA",
      competitions: [{ id: "c9", name: "API Test League", competitionType: "LEAGUE", divisionLevel: 1, gender: "MASCULINE", seasonId: "s1" }],
      stages: [], seasons: [{ id: "s1", name: "Season 2026" }],
      matchesByCompetition: { c9: [{ id: "m1", status: "FINISHED", kickOff: "2026-02-01T13:00:00Z", homeScore: 1, awayScore: 0, homeTeam: { id: "t1", name: "API FC" }, awayTeam: { id: "t2", name: "Test United" } }] },
      standingsByStage: {}, playersByTeam: {},
    }));
    renderAt("/country/morocco");
    const tile = await screen.findByText("API Test League");
    // La liga estática de Marruecos sigue (nada real desaparece).
    expect(screen.getAllByText(/Botola/).length).toBeGreaterThan(0);
    expect(tile.closest("a")).toHaveAttribute("href", "/country/morocco/league/api-c9");
  });

  it("shows the country's real leagues and their teams while the API has none", async () => {
    renderAt("/country/nigeria");
    expect(screen.getAllByText("Nigeria Premier Football League (NPFL)").length).toBeGreaterThan(0);
    expect(screen.getByText("Nigeria National League (NNL)")).toBeInTheDocument();
    expect(screen.getByTitle(/Nigeria National League \(NNL\) · .*Club list pending/)).toHaveClass("dim");
    expect(screen.getByText("Top-flight clubs")).toBeInTheDocument();
    expect(screen.queryByText("MTN Elite One")).not.toBeInTheDocument();

    // El listado de equipos vive en su propia vista: la tarjeta de la liga enlaza a ella.
    expect(screen.queryByText(/Teams by league/)).not.toBeInTheDocument();
    const card = screen.getAllByText("Nigeria Premier Football League (NPFL)").find((n) => n.classList.contains("ct-name")).closest("a");
    expect(card).toHaveAttribute("href", "/country/nigeria/league/ng-d1");
  });

  it("lists the league's teams in its own view, linked to each club", () => {
    renderAt("/country/nigeria/league/ng-d1");
    expect(screen.getAllByText("Nigeria Premier Football League (NPFL)").length).toBeGreaterThan(0);
    const section = screen.getByText(/Teams by league/, { selector: ".card-title" }).closest(".card");
    expect(within(section).queryByText("Demo data")).not.toBeInTheDocument();
    expect(within(section).getByText(/Season 2025–26/)).toBeInTheDocument();
    expect(within(section).getByText("Enyimba").closest("a")).toHaveAttribute("href", "/country/nigeria/club/enyimba");
    expect(within(section).getAllByRole("link").filter((a) => a.getAttribute("href").startsWith("/country/nigeria/club/"))).toHaveLength(20);
    expect(within(section).queryByText(/Source: Wikipedia/)).not.toBeInTheDocument();
  });

  it("groups teams by conference when the league is played that way", () => {
    renderAt("/country/drc/league/cd-d1");
    const section = screen.getByText(/Teams by league/, { selector: ".card-title" }).closest(".card");
    expect(within(section).getByText("Group A")).toBeInTheDocument();
    expect(within(section).getByText("Group B")).toBeInTheDocument();
    expect(within(section).getByText("TP Mazembe")).toBeInTheDocument();
    expect(within(section).getByText("AS Vita Club")).toBeInTheDocument();
  });

  it("opens the league's teams view from its division card", async () => {
    const user = userEvent.setup();
    renderAt("/country/cameroon");
    const card = screen.getAllByText("Elite One").find((n) => n.classList.contains("ct-name")).closest("a");
    await user.click(card);
    const section = await screen.findByText(/Teams by league/, { selector: ".card-title" });
    expect(within(section.closest(".card")).getByText("Coton Sport")).toBeInTheDocument();
  });

  it("keeps Cameroon's real league on the plain /country demo route", () => {
    renderAt("/country");
    const card = screen.getAllByText("Elite One").find((n) => n.classList.contains("ct-name")).closest("a");
    expect(card).toHaveAttribute("href", "/country/cameroon/league/cm-d1");
    expect(screen.getByText("Elite One Clubs")).toBeInTheDocument();
  });

  it("says when the league does not exist or has no team list", () => {
    renderAt("/country/nigeria/league/ng-d2");
    expect(screen.getByText("League not found.")).toBeInTheDocument();
  });
});

describe("country leagues dataset", () => {
  it("covers the 54 African countries, each with a top flight that lists its teams", () => {
    expect(AFRICA_COUNTRY_LIST).toHaveLength(54);
    AFRICA_COUNTRY_LIST.forEach((c) => {
      const data = COUNTRY_LEAGUES[c.iso];
      expect(data, c.iso).toBeDefined();
      expect(data.source, c.iso).toMatch(/^https:\/\/en\.wikipedia\.org\/wiki\//);
      const top = data.leagues.find((l) => l.tier === 1);
      expect(top?.teams.length, c.iso).toBeGreaterThanOrEqual(7);
    });
  });

  it("has no duplicated team inside a league", () => {
    Object.entries(COUNTRY_LEAGUES).forEach(([iso, data]) => {
      data.leagues.forEach((l) => {
        const names = l.teams.map(([name]) => name);
        expect(new Set(names).size, `${iso} ${l.name}`).toBe(names.length);
      });
    });
  });
});
