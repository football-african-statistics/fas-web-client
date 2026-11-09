import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { Routes, Route } from "react-router-dom";
import { render, screen, within, userEvent, chName } from "../../../test/test-utils";
import CountryLeaguePage from "../pages/CountryLeaguePage";
import CountryLeagueSectionPage from "../pages/CountryLeagueSectionPage";
import LeaguePlayerPage from "../../player/pages/LeaguePlayerPage";
import { rankBy } from "../data/leagueStats";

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
    <Route path="/country/:slug/club/:club/player/:player" element={<LeaguePlayerPage />} />
  </Routes>,
  { route },
);
const cardOf = (title) => screen.getByText(new RegExp(title), { selector: ".card-title" }).closest(".card");

describe("rankBy", () => {
  it("ranks with ties sharing the position", () => {
    const r = rankBy([{ name: "A", g: 3 }, { name: "B", g: 5 }, { name: "C", g: 3 }, { name: "D", g: 0 }], "g");
    expect(r.map((x) => [x.name, x.rank])).toEqual([["B", 1], ["A", 2], ["C", 2]]);
  });
});

describe("League leaders next to the standings", () => {
  it("shows top scorers, assists and minutes with links to the full lists and to each player", async () => {
    const user = userEvent.setup();
    renderAt("/country/egypt/league/eg-d1");
    expect(await within(cardOf("Top assists")).findAllByRole("link")).not.toHaveLength(0);
    ["Top scorers", "Top assists", "Most minutes"].forEach((title) => {
      const card = cardOf(title);
      expect(card.closest(".league-layout")).not.toBeNull();
    });
    expect(within(cardOf("Top assists")).getByText(/View all/).closest("a")).toHaveAttribute("href", "/country/egypt/league/eg-d1/assists");
    expect(within(cardOf("Most minutes")).getByText(/View all/).closest("a")).toHaveAttribute("href", "/country/egypt/league/eg-d1/minutes");
    const player = within(cardOf("Top assists")).getAllByRole("link").find((a) => a.getAttribute("href").includes("/player/"));
    const name = player.textContent;
    await user.click(player);
    expect((await screen.findAllByText(chName(name))).length).toBeGreaterThan(0);
    expect((await screen.findAllByText("Assists")).length).toBeGreaterThan(0);
  });

  it("lists every player in the full view, filterable by team", async () => {
    const user = userEvent.setup();
    renderAt("/country/egypt/league/eg-d1/minutes");
    const rows = await within(document.body).findAllByRole("row");
    expect(rows.length).toBeGreaterThan(20);
    await user.selectOptions(screen.getByLabelText(/Team/), "Al Ahly");
    within(document.body).getAllByRole("row").slice(1).forEach((r) => expect(r).toHaveTextContent("Al Ahly"));
  }, 60000);
});
