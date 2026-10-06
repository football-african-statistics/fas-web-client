import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { Routes, Route } from "react-router-dom";
import { render, screen, within } from "../../../test/test-utils";
import CountryClubPage from "./CountryClubPage";
import CountryClubResultsPage from "./CountryClubResultsPage";
import CountryMatchPage from "./CountryMatchPage";
import { mockClubMatches, completeMatch } from "../data/clubMatches";
import { playerValue, squadValueOf, formatEuros } from "../data/clubProfile";
import { toPlayer } from "../hooks/useCountrySquads";
import MATCHES from "../data/matches.json";
import egypt from "../data/squads/eg.json";

beforeEach(() => {
  vi.stubGlobal("fetch", vi.fn(() => Promise.resolve({ ok: false, status: 500, json: () => Promise.resolve({}) })));
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

const renderAt = (route) => render(
  <Routes>
    <Route path="/country/:slug/club/:club" element={<CountryClubPage />} />
    <Route path="/country/:slug/club/:club/results" element={<CountryClubResultsPage />} />
    <Route path="/country/:slug/club/:club/match/:matchId" element={<CountryMatchPage />} />
  </Routes>,
  { route },
);

describe("generated club matches", () => {
  it("match the club's real record in the standings", () => {
    const row = { pld: 9, w: 5, d: 2, l: 2, gf: 14, ga: 8 };
    const ms = mockClubMatches({ club: "A", teams: ["A", "B", "C", "D", "E"], row, season: "2026–27" });
    expect(ms).toHaveLength(9);
    const mine = ms.map((m) => (m.home.club === "A" ? [m.home.score, m.away.score] : [m.away.score, m.home.score]));
    expect(mine.filter(([f, a]) => f > a)).toHaveLength(5);
    expect(mine.filter(([f, a]) => f === a)).toHaveLength(2);
    expect(mine.reduce((s, [f]) => s + f, 0)).toBe(14);
    expect(mine.reduce((s, [, a]) => s + a, 0)).toBe(8);
    expect(mockClubMatches({ club: "A", teams: ["A", "B"], row, season: "2026–27" })).toEqual(mockClubMatches({ club: "A", teams: ["A", "B"], row, season: "2026–27" }));
  });

  it("completes a match with goals that add up to the score, stats and line-ups", () => {
    const squad = egypt["Al Ahly"].squad.map(toPlayer);
    const m = completeMatch({ id: "x", date: "2026-09-20T15:00Z", status: "FT", home: { team: "Al Ahly", club: "Al Ahly", score: 3 }, away: { team: "Zamalek", club: "Zamalek", score: 1 } }, { h: squad, a: egypt.Zamalek.squad.map(toPlayer) });
    expect(m.goals.filter((g) => g.side === "h")).toHaveLength(3);
    expect(m.goals.filter((g) => g.side === "a")).toHaveLength(1);
    expect(squad.map((p) => p.name)).toContain(m.goals.find((g) => g.side === "h").player);
    expect(m.stats.possession[0] + m.stats.possession[1]).toBe(100);
    expect(m.stats.onTarget[0]).toBeGreaterThanOrEqual(3);
    expect(m.lineups.h.players.filter((p) => p[3])).toHaveLength(11);
  });

  it("values players deterministically and sums them into the squad value", () => {
    const squad = egypt["Al Ahly"].squad.map(toPlayer);
    expect(playerValue("EG", "Al Ahly", squad[0])).toBe(playerValue("EG", "Al Ahly", squad[0]));
    expect(squadValueOf("EG", "Al Ahly", squad)).toBe(squad.reduce((s, p) => s + playerValue("EG", "Al Ahly", p), 0));
  });
});

describe("club results and match summary", () => {
  it("shows each player's value and the club's results with links to their summaries", async () => {
    const squad = egypt["Al Ahly"].squad.map(toPlayer);
    const view = renderAt("/country/egypt/club/al-ahly?tab=squad");
    const squadCard = (await screen.findByText("Goalkeepers")).closest(".card");
    const p = squad.find((x) => x.role !== "captain");
    expect(within(squadCard).getByText(p.name, { selector: ".pt-name" }).closest(".player-tile")).toHaveTextContent(formatEuros(playerValue("EG", "Al Ahly", p)));
    view.unmount();
    renderAt("/country/egypt/club/al-ahly?tab=matches");
    const card = (await screen.findByText("Results", { selector: ".card-title" })).closest(".card");
    const link = await within(card).findAllByRole("link").then((ls) => ls.find((l) => l.getAttribute("href").includes("/match/")));
    expect(link.getAttribute("href")).toMatch(/^\/country\/egypt\/club\/al-ahly\/match\//);
  });

  it("uses the real ESPN results, statistics and line-ups when the source has them", async () => {
    const m = MATCHES.ZA.matches.find((x) => x.stats && x.home.club);
    const slug = m.home.club.toLowerCase().normalize("NFD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    renderAt(`/country/south-africa/club/${slug}/match/${m.id}`);
    expect(await screen.findByText(`${m.home.score} – ${m.away.score}`)).toBeInTheDocument();
    const stats = screen.getByText("Statistics").closest(".card");
    expect(stats).toHaveTextContent(`${Math.round(m.stats.possession[0])}%`);
    const lineups = screen.getByText("Line-ups").closest(".card");
    expect(lineups).toHaveTextContent(m.lineups.h.players.find((p) => p[3])[1]);
  });

  it("lists every result of the club", async () => {
    renderAt("/country/egypt/club/al-ahly/results");
    expect((await screen.findAllByText(/Summary/)).length).toBeGreaterThan(0);
  });
});

describe("squad mosaic", () => {
  it("shows each player as a tile with photo (or silhouette), number, position and a link to their page", async () => {
    const { playerPhotoUrl } = await import("../../player/data/playerPhotos");
    const squad = egypt["Al Ahly"].squad.map(toPlayer);
    renderAt("/country/egypt/club/al-ahly?tab=squad");
    const squadCard = (await screen.findByText("Goalkeepers")).closest(".card");
    const tiles = squadCard.querySelectorAll(".player-tile");
    expect(tiles).toHaveLength(squad.length);
    const withPhoto = squad.find((p) => playerPhotoUrl("EG", "Al Ahly", p.name));
    const tile = within(squadCard).getByText(withPhoto.name, { selector: ".pt-name" }).closest(".player-tile");
    expect(tile.querySelector(".pt-photo img").getAttribute("src")).toContain("players/eg/al-ahly/");
    expect(tile).toHaveAttribute("href", expect.stringMatching(/^\/country\/egypt\/club\/al-ahly\/player\//));
    const noPhoto = squad.find((p) => !playerPhotoUrl("EG", "Al Ahly", p.name));
    if (noPhoto) expect(within(squadCard).getByText(noPhoto.name, { selector: ".pt-name" }).closest(".player-tile").querySelector(".pt-photo svg")).not.toBeNull();
    const captain = squad.find((p) => p.role === "captain");
    if (captain) expect(within(squadCard).getByText(captain.name, { selector: ".pt-name" }).closest(".player-tile").querySelector(".pt-cap")).not.toBeNull();
  });
});
