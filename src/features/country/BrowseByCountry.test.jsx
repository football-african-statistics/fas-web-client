/**
 * Listados del menú "Inicio" organizados por país: ligas, entrenadores,
 * jugadores, árbitros, agentes y fútbol femenino (filtro `?country=`).
 */
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, within, userEvent } from "../../test/test-utils";
import LeaguesDirectoryPage from "../league/pages/LeaguesDirectoryPage";
import CoachesDirectoryPage from "../coaching/pages/CoachesDirectoryPage";
import PlayersByCountry from "../player/components/PlayersByCountry";
import RefereesDirectoryPage from "../directories/pages/RefereesDirectoryPage";
import AgentsDirectoryPage from "../directories/pages/AgentsDirectoryPage";
import WomenFootballPage from "../women/pages/WomenFootballPage";
import egypt from "./data/squads/eg.json";
import summary from "./data/squadsSummary.json";
import fifa from "../directories/data/fifaReferees.json";

// Sin API: todas las consultas fallan y cada listado usa sus datos locales.
beforeEach(() => {
  vi.stubGlobal("fetch", vi.fn(() => Promise.resolve({ ok: false, status: 500, json: () => Promise.resolve({}) })));
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

describe("Leagues by country (/leagues)", () => {
  it("lists the 54 countries with their top flight, clubs and standings (real or pending)", () => {
    render(<LeaguesDirectoryPage />, { route: "/leagues" });
    const table = screen.getByText(/National leagues/).closest(".card");
    expect(within(table).getAllByRole("row")).toHaveLength(55); // cabecera + 54 países
    const egypt = within(table).getByText("Egypt").closest("tr");
    expect(within(egypt).getByText("Egyptian Premier League").closest("a")).toHaveAttribute("href", "/country/egypt/league/eg-d1");
    expect(within(egypt).getByText("Egyptian Second Division A")).toBeInTheDocument();
    expect(within(egypt).getByText(/View standings/).closest("a")).toHaveAttribute("href", "/country/egypt/league/eg-d1?tab=standings");
    expect(within(within(table).getByText("Chad").closest("tr")).getByText("Pending")).toBeInTheDocument();
  });

  it("filters by country through ?country=", async () => {
    const user = userEvent.setup();
    render(<LeaguesDirectoryPage />, { route: "/leagues" });
    await user.selectOptions(screen.getByLabelText("Country"), "MA");
    const table = screen.getByText(/National leagues/).closest(".card");
    expect(within(table).getAllByRole("row")).toHaveLength(2);
    expect(within(table).getByText("Botola Pro")).toBeInTheDocument();
  });
});

describe("Coaches by country (/coaches)", () => {
  it("shows every country with its number of club coaches", () => {
    render(<CoachesDirectoryPage />, { route: "/coaches" });
    const egypt = screen.getByRole("button", { name: /Egypt/ });
    expect(egypt).toHaveTextContent(`${summary.EG.coaches} coaches`);
  });

  it("lists a country's club coaches linked to their club", async () => {
    render(<CoachesDirectoryPage />, { route: "/coaches?country=EG" });
    const coach = egypt["Al Ahly"].coach;
    const row = (await screen.findByText(coach)).closest("tr");
    expect(within(row).getByText("Al Ahly").closest("a")).toHaveAttribute("href", "/country/egypt/club/al-ahly");
  });

  it("marks countries without data as pending", async () => {
    const empty = ["ER", "SO", "DJ", "CF"].find((iso) => !summary[iso]?.coaches);
    if (!empty) return;
    render(<CoachesDirectoryPage />, { route: `/coaches?country=${empty}` });
    expect(await screen.findByText(/pending until the data is available/)).toBeInTheDocument();
  });
});

describe("Players by country", () => {
  it("lists a country's players with their club and filters them", async () => {
    const user = userEvent.setup();
    render(<PlayersByCountry />, { route: "/player?country=EG" });
    const first = egypt["Al Ahly"].squad[0][3];
    expect(await screen.findByText(new RegExp(first))).toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText("Club"), "Zamalek");
    expect(screen.queryByText(new RegExp(first))).not.toBeInTheDocument();
    const zamalekPlayer = egypt.Zamalek.squad[0][3];
    expect(screen.getByText(new RegExp(zamalekPlayer)).closest("tr")).toHaveTextContent("Zamalek");
  });

  it("asks to choose a country first", () => {
    render(<PlayersByCountry />, { route: "/player" });
    expect(screen.getByRole("button", { name: /Nigeria/ })).toHaveTextContent(`${summary.NG.players} players`);
  });
});

describe("Referees and agents by country", () => {
  it("does not show demo referees from the old store", async () => {
    render(<RefereesDirectoryPage />, { route: "/referees?country=ET" });
    expect(screen.queryByText("Bamlak Tessema")).not.toBeInTheDocument();
  });

  it("lists the country's FIFA international officials with gender and role filters", async () => {
    const user = userEvent.setup();
    const ga = fifa.GA.officials;
    render(<RefereesDirectoryPage />, { route: "/referees?country=GA" });
    const list = screen.getByText(/FIFA international officials 2026 · Gabon/).closest(".card");
    expect(within(list).getAllByRole("row")).toHaveLength(ga.length + 1);
    await user.selectOptions(within(list).getByLabelText("Gender"), "F");
    expect(within(list).getAllByRole("row")).toHaveLength(ga.filter((o) => o[3] === "F").length + 1 || 1);
    await user.selectOptions(within(list).getByLabelText("Gender"), "");
    await user.selectOptions(within(list).getByLabelText("Role"), "assistant");
    expect(within(list).getAllByRole("row")).toHaveLength(ga.filter((o) => o[1].includes("assistant")).length + 1);
  });

  it("shows every country with its number of FIFA officials", () => {
    render(<RefereesDirectoryPage />, { route: "/referees" });
    expect(screen.getByRole("button", { name: /Nigeria/ })).toHaveTextContent(`${fifa.NG.officials.length} officials`);
  });

  it("shows an empty agents directory when the backend has no agents", async () => {
    vi.stubGlobal("fetch", vi.fn((url, opts) => {
      const body = JSON.parse(opts?.body ?? "{}");
      if (String(body.query).includes("agents(")) {
        return Promise.resolve({
          ok: true,
          json: () => Promise.resolve({
            data: { agents: { items: [], meta: { total: 0, page: 1, limit: 200, totalPages: 0, hasNextPage: false, hasPreviousPage: false } } },
          }),
        });
      }
      return Promise.resolve({ ok: false, status: 500, json: () => Promise.resolve({}) });
    }));
    render(<AgentsDirectoryPage />, { route: "/agents?country=EG" });
    expect(await screen.findByText(/No agents registered yet/i)).toBeInTheDocument();
    expect(screen.queryByText("Fadoul Hassan")).not.toBeInTheDocument();
  });
});

describe("Women's football (/women)", () => {
  it("shows the women's leagues of every country as a mosaic, with their real champion or pending", async () => {
    const { WOMEN_LEAGUES } = await import("../women/data/womenLeagues");
    render(<WomenFootballPage />, { route: "/women?tab=leagues" });
    const card = screen.getByText(/Women's leagues by country/).closest(".card");
    const tiles = card.querySelectorAll(".crest-tile");
    expect(tiles).toHaveLength(54);
    const ng = WOMEN_LEAGUES.NG;
    const tile = within(card).getByText(ng.name, { selector: ".ct-name" }).closest(".crest-tile");
    expect(tile).toHaveTextContent(ng.champion);
    expect(card.querySelectorAll(".crest-tile.dim")).toHaveLength(54 - Object.keys(WOMEN_LEAGUES).length);
  });

  it("has a header with the women's football figures and every tab", () => {
    render(<WomenFootballPage />, { route: "/women" });
    const hero = document.querySelector(".ch-hero");
    expect(hero).toHaveTextContent("Best FIFA ranking");
    expect(hero).toHaveTextContent("Most African titles");
    const tabs = screen.getAllByRole("tab").map((x) => x.textContent).join("|");
    for (const name of ["Overview", "Leagues", "National teams", "Champions", "Top scorers"]) expect(tabs).toContain(name);
  });

  it("ranks the players of the women's national teams by goals", async () => {
    render(<WomenFootballPage />, { route: "/women?tab=players" });
    const names = await screen.findAllByText(/./, { selector: ".pt-name" });
    expect(names.length).toBeGreaterThan(10);
  });
});

describe("Women's football for one country", () => {
  it("shows only that country in every tab, with its national team profile chart", async () => {
    const user = userEvent.setup();
    render(<WomenFootballPage />, { route: "/women?country=EG" });
    const hero = document.querySelector(".ch-hero");
    expect(hero).toHaveTextContent("Egypt");
    expect(await screen.findByText(/National team stats/)).toBeInTheDocument();
    await user.click(screen.getByRole("tab", { name: /National teams/ }));
    const tiles = [...document.querySelectorAll(".crest-tile")].map((x) => x.querySelector(".ct-name").textContent);
    expect(tiles).toEqual(["Egypt"]);
  });
});

describe("Women's football flow (country → league → club → player)", () => {
  it("adds each country's women's league to its leagues, with its own clubs and squads", async () => {
    const { leaguesFor, findClub, isWomenLeague, isWomenClub } = await import("./data/countryLeagues");
    const { loadCountrySquads } = await import("./hooks/useCountrySquads");
    const { WOMEN_LEAGUES } = await import("../women/data/womenLeagues");
    const w = leaguesFor("NG").leagues.find(isWomenLeague);
    expect(w.id).toBe("ng-w1");
    expect(w.name).toBe(WOMEN_LEAGUES.NG.name);
    // Clubes reales de la fuente (≥ 8) y sin chocar con los masculinos.
    expect(w.mock).toBeUndefined();
    for (const [club] of w.teams) expect(findClub("NG", club.toLowerCase().normalize("NFD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""))?.league.id).toBe("ng-w1");
    expect(isWomenClub("NG", w.teams[0][0])).toBe(true);
    const squads = await loadCountrySquads("NG");
    expect(squads[w.teams[0][0]].squad.length).toBeGreaterThanOrEqual(20);
    // Sin lista en la fuente: campeona real + secciones femeninas (generadas).
    const eg = leaguesFor("EG").leagues.find(isWomenLeague);
    expect(eg.mock).toEqual(["teams"]);
    expect(eg.teams[0][0]).toBe(WOMEN_LEAGUES.EG.champion);
  });

  it("keeps the women's league out of the men's divisions and shows it in the women's section", async () => {
    const CountryPage = (await import("./pages/CountryPage")).default;
    const { Routes, Route } = await import("react-router-dom");
    render(<Routes><Route path="/country/:slug" element={<CountryPage />} /></Routes>, { route: "/country/egypt" });
    const tile = (await screen.findByText("Egyptian Women's Premier League", { selector: ".ct-name" })).closest("a");
    expect(tile).toHaveAttribute("href", "/country/egypt/league/eg-w1");
    expect(screen.getAllByText("Egyptian Women's Premier League", { selector: ".ct-name" })).toHaveLength(1);
  });
});
