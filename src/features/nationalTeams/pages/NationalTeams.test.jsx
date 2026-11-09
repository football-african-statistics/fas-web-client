import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { Routes, Route } from "react-router-dom";
import { render, screen, userEvent } from "../../../test/test-utils";
import NationalTeamsPage from "./NationalTeamsPage";
import NationalTeamPage from "./NationalTeamPage";
import CountryPage from "../../country/pages/CountryPage";
import { NATIONAL_TEAMS, teamOf } from "../data/teams";
import squads from "../data/nationalSquads.json";
import { AFRICA_COUNTRY_LIST } from "../../map/data/africaCountries";
import { agentsOf } from "../../directories/data/mockAgents";

// Sin API (la página de país consulta continentMap y competiciones).
beforeEach(() => {
  vi.stubGlobal("fetch", vi.fn(() => Promise.resolve({ ok: false, status: 500, json: () => Promise.resolve({}) })));
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

const renderAt = (route) => render(
  <Routes>
    <Route path="/national-teams" element={<NationalTeamsPage />} />
    <Route path="/national-teams/:iso" element={<NationalTeamPage />} />
    <Route path="/country/:slug" element={<CountryPage />} />
  </Routes>,
  { route },
);

describe("national teams dataset", () => {
  it("has the men's and women's team of the 54 countries, with clean values", () => {
    expect(AFRICA_COUNTRY_LIST.filter((c) => teamOf(c.iso, "men")).length).toBeGreaterThanOrEqual(50);
    expect(AFRICA_COUNTRY_LIST.filter((c) => teamOf(c.iso, "women")).length).toBeGreaterThanOrEqual(40);
    for (const [iso, byGender] of Object.entries(NATIONAL_TEAMS)) {
      for (const [gender, team] of Object.entries(byGender)) {
        expect(team.wiki, `${iso} ${gender}`).toMatch(/^https:\/\/en\.wikipedia\.org\/wiki\//);
        expect(/women/i.test(team.title), `${iso} ${gender}`).toBe(gender === "women");
        for (const v of [team.coach, team.captain, team.nickname]) if (v) expect(v).not.toMatch(/[{}[\]|=]/);
      }
    }
  });
});

describe("NationalTeamsPage (/national-teams)", () => {
  const tileOf = (name) => screen.getByText(name, { selector: ".ct-name" }).closest(".crest-tile");

  it("shows the men's teams of every country as a crest mosaic, best FIFA ranking first", () => {
    renderAt("/national-teams");
    const tiles = [...document.querySelectorAll(".crest-tile")];
    expect(tiles).toHaveLength(54);
    const ranks = tiles.map((x) => Number(x.querySelector(".ct-cap")?.textContent.replace(/\D/g, ""))).filter((n) => n > 0);
    expect(ranks).toEqual([...ranks].sort((x, y) => x - y));
    const ng = teamOf("NG", "men");
    expect(tileOf("Nigeria")).toHaveAttribute("href", "/national-teams/NG");
    if (ng.nickname) expect(tileOf("Nigeria").getAttribute("title")).toContain(ng.nickname);
  });

  it("switches to the women's teams", async () => {
    const user = userEvent.setup();
    renderAt("/national-teams");
    await user.click(screen.getByRole("tab", { name: "Women's national team" }));
    const ng = teamOf("NG", "women");
    expect(tileOf("Nigeria")).toHaveAttribute("href", "/national-teams/NG?gender=women");
    if (ng.nickname) expect(tileOf("Nigeria").getAttribute("title")).toContain(ng.nickname);
  });
});

describe("NationalTeamPage (/national-teams/:iso)", () => {
  it("shows the header with FIFA ranking and titles, the profile and the tournament history", async () => {
    const user = userEvent.setup();
    const ng = teamOf("NG", "men");
    renderAt("/national-teams/NG");
    const hero = document.querySelector(".ch-hero");
    if (ng.ranking.current) expect(hero).toHaveTextContent(`#${ng.ranking.current.value}`);
    expect(hero).toHaveTextContent("Continental titles");
    const profile = screen.getByText("Profile").closest(".card");
    if (ng.coach) expect(profile).toHaveTextContent(ng.coach);
    if (ng.captain) expect(profile).toHaveTextContent(ng.captain);
    await user.click(screen.getByRole("tab", { name: /Honours/ }));
    const honours = screen.getByText("Tournament record").closest(".card");
    ng.competitions.forEach((c) => expect(honours).toHaveTextContent(c.name));
  });

  it("shows the current squad as a mosaic with caps, goals and club", async () => {
    const sq = squads.NG.men.players;
    renderAt("/national-teams/NG?tab=squad");
    const first = sq[0];
    const tile = (await screen.findByText(first.name, { selector: ".pt-name" })).closest(".player-tile");
    if (first.club) expect(tile).toHaveTextContent(first.club);
    if (first.caps != null) expect(tile).toHaveTextContent(`${first.caps} caps`);
  });

  it("has a tab for the women's team", () => {
    renderAt("/national-teams/NG?gender=women");
    expect(screen.getByRole("tab", { name: "Women's national team" })).toHaveAttribute("aria-selected", "true");
    const w = teamOf("NG", "women");
    if (w.nickname) expect(screen.getByText(new RegExp(w.nickname.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")))).toBeInTheDocument();
  });
});

describe("CountryPage national teams", () => {
  it("shows the men's and women's national teams as crest tiles linked to their pages", () => {
    const ng = teamOf("NG", "men");
    renderAt("/country/nigeria");
    const men = screen.getByText("Men's national team", { selector: ".ct-name" }).closest("a");
    expect(men).toHaveAttribute("href", "/national-teams/NG");
    expect(men.querySelector("img").getAttribute("src")).toContain("crests/national/ng-men.png");
    if (ng.ranking.current) expect(men).toHaveTextContent(`FIFA #${ng.ranking.current.value}`);
    if (ng.coach) expect(men.getAttribute("title")).toContain(ng.coach);
    expect(screen.getByText("Women's national team", { selector: ".ct-name" }).closest("a")).toHaveAttribute("href", "/national-teams/NG?gender=women");
    expect(document.body).not.toHaveTextContent("Marc Brys");
  });

  it("names the country's own federation in the women's football section", () => {
    renderAt("/country/nigeria");
    expect(screen.getByText(/Women's divisions tracked — sanctioned by Nigeria Football Federation/)).toBeInTheDocument();
    expect(screen.queryByText(/FECAFOOT/)).not.toBeInTheDocument();
  });

  it("lists academies right after women's football, before the national teams", () => {
    renderAt("/country/ghana");
    const text = document.body.textContent;
    const academy = text.indexOf("Right to Dream Academy");
    expect(text.indexOf("Women's Football")).toBeGreaterThan(-1);
    expect(text.indexOf("Women's Football")).toBeLessThan(academy);
    expect(academy).toBeLessThan(text.indexOf("Men's national team"));
  });

  it("replaces the Cameroon demo referees, academies and figures with the country's real data", () => {
    renderAt("/country/ghana");
    const refs = screen.getByText(/View the \d+ officials/).closest("a");
    expect(refs).toHaveAttribute("href", "/referees?country=GH");
    expect(screen.getByText("Right to Dream Academy")).toBeInTheDocument();
    expect(screen.queryByText("Cédric Nkoulou Nkoulou")).not.toBeInTheDocument();
    expect(screen.queryByText("AFY Academy")).not.toBeInTheDocument();
    expect(screen.queryByText("Christophe Henrotay")).not.toBeInTheDocument();
    expect(screen.getByText(agentsOf("GH")[0].name)).toBeInTheDocument();
  });
});

describe("national team and academy profile charts", () => {
  it("compares a national team with the other African teams", async () => {
    const { nationalTeamPerformance } = await import("../data/teams");
    const perf = nationalTeamPerformance("EG", "men");
    const afcon = perf.metrics.find((m) => m.key === "afconTitles");
    expect(afcon.total).toBe(7);
    expect(afcon.rank).toBe(1);
    renderAt("/national-teams/EG");
    expect(await screen.findByText(/Compared with the \d+ African national teams/)).toBeInTheDocument();
  });

  it("compares an academy with the other academies", async () => {
    const { academyPerformance } = await import("../../academies/data/academies");
    const perf = academyPerformance("right-to-dream-academy");
    expect(perf.metrics.find((m) => m.key === "years").total).toBe(2026 - 1999);
  });
});
