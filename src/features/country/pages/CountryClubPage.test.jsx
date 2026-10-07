import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { Routes, Route } from "react-router-dom";
import { render, screen, within, waitFor, userEvent } from "../../../test/test-utils";
import CountryClubPage from "./CountryClubPage";
import CountryPage from "./CountryPage";
import CountryLeaguePage from "./CountryLeaguePage";
import { COUNTRY_LEAGUES, clubSlug, findClub } from "../data/countryLeagues";
import egypt from "../data/squads/eg.json";

// Sin API (continentMap falla) → fallback local de los 54 países.
beforeEach(() => {
  vi.stubGlobal("fetch", vi.fn(() => Promise.resolve({ ok: false, status: 500, json: () => Promise.resolve({}) })));
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

const renderAt = (route) => render(
  <Routes>
    <Route path="/country/:slug" element={<CountryPage />} />
    <Route path="/country/:slug/league/:league" element={<CountryLeaguePage />} />
    <Route path="/country/:slug/club/:club" element={<CountryClubPage />} />
  </Routes>,
  { route },
);

describe("CountryClubPage", () => {
  it("shows the club's real coach and squad grouped by position", async () => {
    const ahly = egypt["Al Ahly"];
    renderAt("/country/egypt/club/al-ahly");
    expect(screen.getByText("Al Ahly", { selector: ".ch-name" })).toBeInTheDocument();
    expect(screen.getAllByText("Egyptian Premier League").length).toBeGreaterThan(0);

    const user = userEvent.setup();
    await user.click(screen.getByRole("tab", { name: /Coaching staff/ }));
    expect((await screen.findAllByText(ahly.coach)).length).toBeGreaterThan(0);
    await user.click(screen.getByRole("tab", { name: /Squad/ }));
    const squad = screen.getByText("Squad", { selector: ".card-title" }).closest(".card");
    expect(squad.querySelector(".card-head .badge")).toHaveTextContent(String(ahly.squad.length));
    expect(within(squad).getByText("Goalkeepers")).toBeInTheDocument();
    expect(within(squad).getByText("Forwards")).toBeInTheDocument();
    const firstName = ahly.squad[0][3];
    expect(within(squad).getByText(new RegExp(firstName))).toBeInTheDocument();
    expect(screen.queryByText(/view source/)).not.toBeInTheDocument();
    expect(screen.queryByText("Demo data")).not.toBeInTheDocument();
  });

  it("says the squad is pending when no public source lists it", async () => {
    // Un club de la lista sin plantilla en los datos.
    const iso = "BJ";
    const data = JSON.parse(fs.readFileSync(path.resolve("src/features/country/data/squads/bj.json"), "utf8"));
    const [name] = COUNTRY_LEAGUES[iso].leagues[0].teams.find(([n]) => !data[n]?.squad?.length);
    renderAt(`/country/benin/club/${clubSlug(name)}?tab=squad`);
    expect(screen.getByText(name, { selector: ".ch-name" })).toBeInTheDocument();
    expect(await screen.findByText(/Squad list pending/)).toBeInTheDocument();
  });

  it("links to the other clubs of the same league and back to the country", () => {
    renderAt("/country/egypt/club/al-ahly?tab=league");
    expect(screen.getByText("Zamalek", { selector: ".ct-name" }).closest("a")).toHaveAttribute("href", "/country/egypt/club/zamalek");
    expect(screen.getByRole("link", { name: "← Egypt" })).toHaveAttribute("href", "/country/egypt");
  });

  it("says when the club does not exist", () => {
    renderAt("/country/egypt/club/nope");
    expect(screen.getByText("Club not found.")).toBeInTheDocument();
  });
});

describe("CountryPage teams and coaches", () => {
  it("links each team to its club view and lists the clubs' real coaches", async () => {
    renderAt("/country/egypt/league/eg-d1");
    const section = screen.getByText(/Teams by league/, { selector: ".card-title" }).closest(".card");
    expect(within(section).getByText("Zamalek").closest("a")).toHaveAttribute("href", "/country/egypt/club/zamalek");
    // El entrenador va en el texto emergente del escudo (las plantillas se cargan bajo demanda).
    await waitFor(() => expect(within(section).getByText("Al Ahly", { selector: ".ct-name" }).closest("a").getAttribute("title")).toContain(egypt["Al Ahly"].coach));
  });

  it("lists the clubs' real coaches in the country page", async () => {
    renderAt("/country/egypt");
    expect((await screen.findAllByText(egypt["Al Ahly"].coach)).length).toBeGreaterThan(0);
  });
});

describe("club squads dataset", () => {
  const dir = path.resolve("src/features/country/data/squads");
  const files = fs.readdirSync(dir).filter((f) => f.endsWith(".json"));

  it("only has clubs that exist in the country's leagues, with clean values", () => {
    expect(files.length).toBeGreaterThan(40);
    for (const f of files) {
      const iso = f.replace(".json", "").toUpperCase();
      const data = JSON.parse(fs.readFileSync(path.join(dir, f), "utf8"));
      for (const [club, info] of Object.entries(data)) {
        expect(findClub(iso, clubSlug(club)), `${iso} ${club}`).not.toBeNull();
        expect(info.wiki).toMatch(/^https:\/\/en\.wikipedia\.org\/wiki\//);
        if (info.coach) expect(info.coach, `${iso} ${club}`).not.toMatch(/[{}[\]|=]/);
        for (const row of info.squad) {
          expect(row[3], `${iso} ${club}`).toBeTruthy();
          expect(row[3]).not.toMatch(/[{}[\]|=]/);
        }
      }
    }
  });
});

describe("Club header", () => {
  it("summarises the club's matches and shows its main formation, consistent with its results", async () => {
    const { clubMatchesFrom } = await import("../hooks/useClubMatches");
    const { clubSummary, mainFormationOf } = await import("../data/clubMatches");
    const { findClub } = await import("../data/countryLeagues");
    const STANDINGS = (await import("../data/standings.json")).default;
    const MATCHES = (await import("../data/matches.json")).default;
    const club = findClub("EG", "al-ahly");
    const { matches } = clubMatchesFrom(club, STANDINGS.EG, MATCHES.EG);
    const s = clubSummary(club.name, matches);
    expect(s.w.total + s.d.total + s.l.total).toBe(s.played);
    expect(s.w.home + s.w.away).toBe(s.w.total);
    expect(s.trend.length).toBe(Math.min(5, s.played));

    renderAt("/country/egypt/club/al-ahly");
    const hero = document.querySelector(".club-hero");
    await waitFor(() => expect(hero).toHaveTextContent(`Matches played${s.played}`));
    expect(hero).toHaveTextContent(`Wins${s.w.total}(${s.w.home} - ${s.w.away})`);
    expect(hero).toHaveTextContent(`${s.gf} - ${s.ga}`);
    const { formation } = mainFormationOf(club.name, matches);
    expect(hero).toHaveTextContent(`Main formation${formation}`);
    expect(hero.querySelectorAll("svg circle[r='2.6']")).toHaveLength(11);
    expect(hero.querySelectorAll(".ch-trend a")).toHaveLength(s.trend.length);
    expect(hero.querySelector(".ch-trend a")).toHaveAttribute("href", expect.stringMatching(/^\/country\/egypt\/club\/al-ahly\/match\//));
  });

  it("gives each club its own formation, used by its coach too", async () => {
    const { formationOf, FORMATIONS } = await import("../data/clubMatches");
    const clubs = COUNTRY_LEAGUES.EG.leagues[0].teams.map(([n]) => n);
    expect(new Set(clubs.map(formationOf)).size).toBeGreaterThan(3);
    for (const c of clubs) expect(FORMATIONS).toContain(formationOf(c));
  });
});

describe("Team stats", () => {
  const load = async () => {
    const { clubMatchesFrom } = await import("../hooks/useClubMatches");
    const { clubPerformance } = await import("../data/clubPerformance");
    const { findClub } = await import("../data/countryLeagues");
    const STANDINGS = (await import("../data/standings.json")).default;
    const MATCHES = (await import("../data/matches.json")).default;
    const club = findClub("EG", "al-ahly");
    const perf = clubPerformance(club.name, club.league, (c) => clubMatchesFrom(c, STANDINGS.EG, MATCHES.EG), { [club.name]: egypt["Al Ahly"] });
    return { club, perf };
  };

  it("ranks the club against its league with the same matches as its header", async () => {
    const { perf } = await load();
    expect(perf.metrics).toHaveLength(13);
    const goals = perf.metrics.find((m) => m.key === "goals");
    const conceded = perf.metrics.find((m) => m.key === "goalsConceded");
    // Mismos goles que la cabecera (9 - 3 en 5 partidos para Al Ahly con los datos actuales).
    expect(goals.avg).toBe(Math.round((goals.total / perf.played) * 10) / 10);
    for (const m of perf.metrics) {
      expect(m.rank).toBeGreaterThanOrEqual(1);
      expect(m.rank).toBeLessThanOrEqual(perf.clubs);
      expect(m.score).toBeGreaterThanOrEqual(0);
      expect(m.score).toBeLessThanOrEqual(100);
      expect(m.leagueMax).toBeGreaterThanOrEqual(m.avg);
    }
    // En "menos es mejor", el 1.º es quien menos encaja.
    expect(conceded.better).toBe("low");
  });

  it("shows the club details first, the table before the chart, and opens on bars", async () => {
    const user = (await import("../../../test/test-utils")).userEvent.setup();
    renderAt("/country/egypt/club/al-ahly");
    const card = (await screen.findByText(/Team stats/)).closest(".card");
    expect(within(card).getAllByText(/Goals conceded/).length).toBeGreaterThan(1); // gráfico y tabla
    expect(within(card).getAllByRole("row")).toHaveLength(14);
    expect(within(card).getByRole("radio", { name: "Bar" })).toHaveAttribute("aria-checked", "true");
    expect(card.querySelectorAll("svg path")).toHaveLength(0);
    expect(card.querySelector(".perf-grid")).toHaveClass("perf-chart-right");
    expect(within(card).getByText(/Egyptian Premier League \(matches/)).toBeInTheDocument();
    const details = screen.getByText(/Club details|Club Details/).closest(".card");
    expect(card.closest(".ov-grid")).toHaveClass("ov-side-left");
    expect(details.closest(".ov-grid")).toBe(card.closest(".ov-grid"));
    await user.click(within(card).getByRole("radio", { name: "Polar" }));
    expect(card.querySelectorAll("svg path")).toHaveLength(13);
  });
});

describe("club tabs", () => {
  it("opens on the overview and has every club tab", () => {
    renderAt("/country/egypt/club/al-ahly");
    const tabs = screen.getAllByRole("tab").map((x) => x.textContent);
    for (const name of ["Overview", "Squad", "Coaching staff", "Matches", "Stats", "Transfers", "League", "Multimedia"]) expect(tabs.join("|")).toContain(name);
    expect(screen.getByRole("tab", { name: /Overview/ })).toHaveAttribute("aria-selected", "true");
    expect(screen.queryByText("Squad", { selector: ".card-title" })).not.toBeInTheDocument();
  });

  it("shows the team stats with the same goals as its header", async () => {
    const { clubMatchesFrom } = await import("../hooks/useClubMatches");
    const { clubSummary, findClub } = { ...(await import("../data/clubMatches")), ...(await import("../data/countryLeagues")) };
    const STANDINGS = (await import("../data/standings.json")).default;
    const MATCHES = (await import("../data/matches.json")).default;
    const club = findClub("EG", "al-ahly");
    const sum = clubSummary(club.name, clubMatchesFrom(club, STANDINGS.EG, MATCHES.EG).matches);
    renderAt("/country/egypt/club/al-ahly?tab=stats");
    const card = (await screen.findByText(/📈 Stats/, { selector: ".card-title" })).closest(".card");
    await waitFor(() => expect(within(card).getByText("Goals").closest("tr")).toHaveTextContent(String(sum.gf)));
    expect(within(card).getByText("Goals conceded").closest("tr")).toHaveTextContent(String(sum.ga));
    expect(within(card).getByText("Clean sheets")).toBeInTheDocument();
  });

  it("lists arrivals and departures, the league position and the club's media", async () => {
    let view = renderAt("/country/egypt/club/al-ahly?tab=transfers");
    expect(await screen.findByText(/⬇️ Arrivals/, { selector: ".card-title" })).toBeInTheDocument();
    expect(screen.getByText(/⬆️ Departures/, { selector: ".card-title" })).toBeInTheDocument();
    view.unmount();
    view = renderAt("/country/egypt/club/al-ahly?tab=league");
    expect(await screen.findByText(/Position \(of \d+\)/)).toBeInTheDocument();
    view.unmount();
    renderAt("/country/egypt/club/al-ahly?tab=media");
    expect(await screen.findByText(/🎬 Videos/, { selector: ".card-title" })).toBeInTheDocument();
  });
});
