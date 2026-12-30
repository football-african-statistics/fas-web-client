import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { Routes, Route } from "react-router-dom";
import { render, screen, within, waitFor, userEvent, chName } from "../../../test/test-utils";
import LeaguePlayerPage from "./LeaguePlayerPage";
import REAL from "../data/leaguePlayers.json";
import { playerPath, playerProfile } from "../data/playerProfile";
import { toPlayer } from "../../country/hooks/useCountrySquads";
import egypt from "../../country/data/squads/eg.json";

beforeEach(() => {
  vi.stubGlobal("fetch", vi.fn(() => Promise.resolve({ ok: false, status: 500, json: () => Promise.resolve({}) })));
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

const renderAt = (route) => render(<Routes><Route path="/country/:slug/club/:club/player/:player" element={<LeaguePlayerPage />} /></Routes>, { route });

describe("league player profile", () => {
  it("keeps real data and generates the rest per player", () => {
    const p = toPlayer(egypt["Al Ahly"].squad[0]);
    const prof = playerProfile({ iso: "EG", club: "Al Ahly", player: p, real: REAL.EG["al-ahly"]["mohamed-el-shenawy"], country: "Egypt" });
    expect(prof.born).toBe("1988-12-18");
    expect(prof.height).toBe(191);
    expect(prof.mock).not.toContain("born");
  });
});

describe("LeaguePlayerPage", () => {
  it("shows profile, contract, season stats and career", async () => {
    renderAt(playerPath("egypt", "Al Ahly", "Mohamed El Shenawy"));
    expect(await screen.findByText(chName("Mohamed El Shenawy"))).toBeInTheDocument();
    expect(await screen.findByText(/1\.91 m/)).toBeInTheDocument();
    expect(screen.getByText("Contract & value").closest(".card")).toHaveTextContent("€");
    expect(document.querySelector(".ch-hero")).toHaveTextContent("Matches played");
    expect(screen.getByRole("tab", { name: /Overview/ })).toHaveAttribute("aria-selected", "true");
    const user = userEvent.setup();
    await user.click(screen.getByRole("tab", { name: /Career/ }));
    expect(screen.getByText("Club career").closest(".card")).toHaveTextContent("Petrojet");
    expect(screen.getByText("National team").closest(".card")).toHaveTextContent("Egypt");
  });

  it("has every tab, each with its content, consistent with the season", async () => {
    const { clubMatchesFrom } = await import("../../country/hooks/useClubMatches");
    const { findClub } = await import("../../country/data/countryLeagues");
    const { seasonStats } = await import("../data/playerProfile");
    const STANDINGS = (await import("../../country/data/standings.json")).default;
    const MATCHES = (await import("../../country/data/matches.json")).default;
    const egypt = JSON.parse((await import("node:fs")).readFileSync("src/features/country/data/squads/eg.json", "utf8"));
    const club = findClub("EG", "al-ahly");
    const { matches } = clubMatchesFrom(club, STANDINGS.EG, MATCHES.EG);
    const name = "Mohamed El Shenawy";
    const st = seasonStats(name, club.name, matches, egypt);
    const base = playerPath("egypt", "Al Ahly", name);

    let view = renderAt(`${base}?tab=matches`);
    const table = (await screen.findByText(/Full matches/, { selector: ".card-title" })).closest(".card");
    await waitFor(() => expect(within(table).getAllByRole("row")).toHaveLength(st.played.length + 1));
    expect(within(table).getAllByRole("link")[0].getAttribute("href")).toMatch(/\/club\/al-ahly\/match\//);

    view.unmount();
    view = renderAt(`${base}?tab=stats`);
    const stats = (await screen.findByText(/Stats/, { selector: ".card-title" })).closest(".card");
    await waitFor(() => expect(within(stats).getByText("Minutes").closest("tr")).toHaveTextContent(String(st.minutes)));
    expect(within(stats).getByText("Shots").closest("tr")).toHaveTextContent(String(st.shots));

    view.unmount();
    view = renderAt(`${base}?tab=transfers`);
    expect(await screen.findByText(/Transfers/, { selector: ".card-title" })).toBeInTheDocument();

    view.unmount();
    view = renderAt(`${base}?tab=media`);
    expect(await screen.findByText(/Videos/, { selector: ".card-title" })).toBeInTheDocument();
    expect(await screen.findByText(/Photos/, { selector: ".card-title" })).toBeInTheDocument();

    // "Events" pasó a "Highlights"; los enlaces antiguos (?tab=events) abren Highlights.
    view.unmount();
    renderAt(`${base}?tab=events`);
    expect(await screen.findByRole("tab", { name: /Highlights/ })).toHaveAttribute("aria-selected", "true");
    expect(screen.queryByRole("tab", { name: /Events/ })).not.toBeInTheDocument();
  });

  it("shows highlight videos by category, ordered by the player's qualities", async () => {
    const user = userEvent.setup();
    renderAt(`${playerPath("egypt", "Al Ahly", "Mohamed El Shenawy")}?tab=highlights`);
    const card = (await screen.findByText(/Highlights/, { selector: ".card-title" })).closest(".card");
    const tiles = within(card).getAllByRole("button");
    expect(tiles[0]).toHaveTextContent("Automatic video report");
    expect(tiles[1]).toHaveTextContent("Best actions");
    expect(tiles[0]).toHaveAttribute("aria-pressed", "true");
    // Un portero: sin clips de desmarques ni de centros.
    expect(within(card).queryByText(/Off-ball movement/)).not.toBeInTheDocument();
    expect(within(card).queryByText(/Crosses/)).not.toBeInTheDocument();

    const clearances = within(card).getByRole("button", { name: /Clearances/ });
    await user.click(clearances);
    expect(clearances).toHaveAttribute("aria-pressed", "true");
    const list = screen.getByText(/Clearances/, { selector: ".card-title" }).closest(".card");
    const videos = within(list).getAllByRole("link");
    expect(videos.length).toBeGreaterThan(0);
    expect(videos[0].getAttribute("href")).toMatch(/\/match\/[^/]+#video$/);
  });

  it("compares the player with the league players in his position on the overview", async () => {
    renderAt(playerPath("egypt", "Al Ahly", "Mohamed El Shenawy"));
    const card = (await screen.findByText(/Player stats/)).closest(".card");
    // Igual que la ficha de club: perfil a la izquierda, tabla antes que el gráfico y barras por defecto.
    expect(card.closest(".ov-grid")).toHaveClass("ov-side-left");
    expect(card.querySelector(".perf-grid")).toHaveClass("perf-chart-right");
    const basePaths = card.querySelectorAll("svg path").length;
    await userEvent.setup().click(within(card).getByRole("radio", { name: "Polar" }));
    expect(card.querySelectorAll("svg path").length).toBe(basePaths + 12);
    expect(within(card).getByText(/Compared with the \d+ players in his position \(Goalkeeper\)/)).toBeInTheDocument();
  });

  it("summarises the player's season in the header, with the same numbers as his matches", async () => {
    const { clubMatchesFrom } = await import("../../country/hooks/useClubMatches");
    const { findClub } = await import("../../country/data/countryLeagues");
    const { seasonStats } = await import("../data/playerProfile");
    const STANDINGS = (await import("../../country/data/standings.json")).default;
    const MATCHES = (await import("../../country/data/matches.json")).default;
    const egypt = JSON.parse((await import("node:fs")).readFileSync("src/features/country/data/squads/eg.json", "utf8"));
    const club = findClub("EG", "al-ahly");
    const { matches } = clubMatchesFrom(club, STANDINGS.EG, MATCHES.EG);
    const st = seasonStats("Mohamed El Shenawy", club.name, matches, egypt);

    renderAt(playerPath("egypt", "Al Ahly", "Mohamed El Shenawy"));
    const hero = await screen.findByText("Matches played").then((n) => n.closest(".ch-hero"));
    await waitFor(() => expect(hero).toHaveTextContent(`Matches played${st.apps}(${st.starts} - ${st.apps - st.starts})`));
    expect(hero).toHaveTextContent(`Minutes${st.minutes}′`);
    expect(hero).toHaveTextContent("Goalkeeper");
    expect(hero.querySelectorAll(".ch-trend a")).toHaveLength(Math.min(5, st.played.length));
    // Portero: su punto resaltado es el de la portería (el primero).
    const dots = hero.querySelectorAll("svg circle[r='4']");
    expect(dots).toHaveLength(1);
    expect(Number(dots[0].getAttribute("cx"))).toBeLessThan(10);
    expect(within(hero).getByText("Al Ahly").closest("a")).toHaveAttribute("href", "/country/egypt/club/al-ahly");
  });

  it("says when the player does not exist", async () => {
    renderAt("/country/egypt/club/al-ahly/player/nobody");
    expect(await screen.findByText("Player not found.")).toBeInTheDocument();
  });
});

describe("player heat map", () => {
  it("is deterministic, follows the player's position and is empty without minutes", async () => {
    const { heatmapPoints } = await import("../data/playerHeatmap");
    const { pitchSlotOf, PITCH } = await import("../../country/data/clubMatches");
    const gk = { formation: "4-3-3", slot: pitchSlotOf("4-3-3", "GK"), pos: "GK", seed: "Al Ahly|Keeper", minutes: 900 };
    const fw = { formation: "4-3-3", slot: pitchSlotOf("4-3-3", "FW", 1), pos: "FW", seed: "Al Ahly|Striker", minutes: 900 };
    expect(heatmapPoints(gk)).toEqual(heatmapPoints(gk));
    const avg = (pts) => pts.reduce((s, p) => s + p.x, 0) / pts.length;
    expect(avg(heatmapPoints(gk))).toBeLessThan(PITCH.W * 0.2);
    expect(avg(heatmapPoints(fw))).toBeGreaterThan(PITCH.W * 0.6);
    expect(heatmapPoints({ ...gk, minutes: 0 })).toEqual([]);
  });

  it("generates one heat map per match: more minutes, more points, and each shot near the rival box", async () => {
    const { matchHeatmapPoints } = await import("../data/playerHeatmap");
    const { pitchSlotOf, PITCH } = await import("../../country/data/clubMatches");
    const fw = { formation: "4-3-3", slot: pitchSlotOf("4-3-3", "FW", 1), pos: "FW", seed: "Al Ahly|Striker|m1", minutes: 90 };
    expect(matchHeatmapPoints(fw)).toEqual(matchHeatmapPoints(fw));
    expect(matchHeatmapPoints(fw)).not.toEqual(matchHeatmapPoints({ ...fw, seed: "Al Ahly|Striker|m2" }));
    expect(matchHeatmapPoints({ ...fw, minutes: 20 }).length).toBeLessThan(matchHeatmapPoints(fw).length);
    const shots = matchHeatmapPoints({ ...fw, shots: 3 }).slice(-3);
    expect(shots.every((p) => p.x > PITCH.W - 30)).toBe(true);
    expect(matchHeatmapPoints({ ...fw, minutes: 0 })).toEqual([]);
  });

  it("shows only the player's dot on the position pitch, and the heat map beside it", async () => {
    renderAt(playerPath("egypt", "Al Ahly", "Mohamed El Shenawy"));
    const hero = await screen.findByText("Matches played").then((n) => n.closest(".ch-hero"));
    const [position, heat] = hero.querySelectorAll(".ph-pitches svg");
    expect(position.querySelectorAll(":scope > circle")).toHaveLength(1);
    expect(within(hero).getByText("Heat map")).toBeInTheDocument();
    await waitFor(() => expect(heat.querySelectorAll("g[filter] circle").length).toBeGreaterThan(0));
  });
});

describe("full matches tab", () => {
  const open = async () => {
    renderAt(`${playerPath("egypt", "Al Ahly", "Mohamed El Shenawy")}?tab=matches`);
    const card = (await screen.findByText(/Full matches/, { selector: ".card-title" })).closest(".card");
    const shell = card.closest(".matches-table-shell");
    const rows = () => [...card.querySelectorAll("tbody tr.fm-row")];
    const total = () => Number(shell.querySelector(".fm-foot span").textContent.match(/\d+/)[0]);
    return { card, shell, rows, total, user: userEvent.setup() };
  };

  it("filters by result, role and venue, and clears the filters", async () => {
    const { card, shell, rows, total, user } = await open();
    const all = total();
    expect(rows()).toHaveLength(Math.min(all, 25));
    const clear = within(shell).getByRole("button", { name: "Clear filters" });
    expect(clear).toBeDisabled();

    await user.selectOptions(within(shell).getByLabelText("All results"), "W");
    expect(rows().every((r) => r.querySelector(".fp").textContent === "W")).toBe(true);
    await user.selectOptions(within(shell).getByLabelText("Home / Away"), "home");
    expect(rows().every((r) => /^vs/.test(r.cells[1].textContent))).toBe(true);
    expect(total()).toBeLessThan(all);

    await user.click(clear);
    expect(total()).toBe(all);
    await user.type(within(shell).getByLabelText("Search opponent"), "zzzz");
    expect(within(card).getByText("No matches with these filters.")).toBeInTheDocument();
  });

  it("shows more filters, sorts by a column and paginates", async () => {
    const { card, shell, rows, user } = await open();
    await user.click(within(shell).getByRole("button", { name: /More filters/ }));
    expect(within(shell).getByLabelText("Minutes played")).toBeInTheDocument();
    expect(within(shell).getByLabelText("Rating")).toBeInTheDocument();

    await user.click(within(card).getByRole("button", { name: /^Min/ }));
    const mins = rows().map((r) => parseInt(r.cells[4].textContent, 10));
    expect(mins).toEqual([...mins].sort((a, b) => b - a));

    await user.selectOptions(within(shell).getByLabelText(/Rows per page/), "10");
    expect(rows().length).toBeLessThanOrEqual(10);
    // Con pocos partidos la paginación se oculta; si hay varias páginas,
    // Previous debe existir y estar deshabilitado en la primera.
    const prev = within(shell).queryByRole("button", { name: /Previous/ });
    if (prev) expect(prev).toBeDisabled();
  });

  it("opens a match as an accordion and links its video", async () => {
    const { card, rows, user } = await open();
    const first = within(rows()[0]).getByRole("button");
    await user.click(first);
    expect(first).toHaveAttribute("aria-expanded", "true");
    const panel = card.querySelector(`#${first.getAttribute("aria-controls")}`);
    expect(within(panel).getByText("Minutes")).toBeInTheDocument();
    expect(within(panel).getByRole("img", { name: "Heat map" })).toBeInTheDocument();
    expect(within(rows()[0]).getByRole("link", { name: "Watch match video" }).getAttribute("href")).toMatch(/#video$/);
    await user.click(first);
    expect(card.querySelector(`#${first.getAttribute("aria-controls")}`)).toBeNull();
  });
});

describe("season tab", () => {
  it("lists the season's matches in their own tab, not on the overview", async () => {
    const user = userEvent.setup();
    renderAt(playerPath("egypt", "Al Ahly", "Mohamed El Shenawy"));
    await screen.findByText(/Player stats/);
    expect(screen.queryByText("Season", { selector: ".card-title" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("tab", { name: /Season/ }));
    const card = screen.getByText("Season", { selector: ".card-title" }).closest(".card");
    expect(within(card).getAllByRole("link", { name: "Watch match video" })[0].getAttribute("href")).toMatch(/\/club\/al-ahly\/match\/[^/]+#video$/);
  });

  it("opens one match at a time as an accordion with the player's numbers in that match", async () => {
    const user = userEvent.setup();
    renderAt(`${playerPath("egypt", "Al Ahly", "Mohamed El Shenawy")}?tab=season`);
    const card = (await screen.findByText("Season", { selector: ".card-title" })).closest(".card");
    const [first, second] = within(card).getAllByRole("button");
    expect(first).toHaveAttribute("aria-expanded", "false");
    expect(within(card).queryByText("Match page →", { exact: false })).not.toBeInTheDocument();

    await user.click(first);
    expect(first).toHaveAttribute("aria-expanded", "true");
    const panel = card.querySelector(`#${first.getAttribute("aria-controls")}`);
    for (const label of ["Minutes", "Rating", "Passes"]) expect(within(panel).getByText(label)).toBeInTheDocument();
    expect(within(panel).getByRole("link", { name: /Match page/ }).getAttribute("href")).toMatch(/\/match\//);
    expect(within(panel).getByRole("img", { name: "Heat map" }).querySelectorAll("g[filter] circle").length).toBeGreaterThan(0);

    await user.click(second);
    expect(first).toHaveAttribute("aria-expanded", "false");
    expect(second).toHaveAttribute("aria-expanded", "true");
    await user.click(second);
    expect(second).toHaveAttribute("aria-expanded", "false");
  });
});
