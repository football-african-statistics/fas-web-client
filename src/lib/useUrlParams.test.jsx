import { describe, it, expect } from "vitest";
import { Routes, Route, Link, useLocation } from "react-router-dom";
import { render, screen, fireEvent, waitFor } from "../test/test-utils";
import FasPlayersDirectory from "../features/player/components/FasPlayersDirectory";
import LeagueStandings from "../features/country/components/LeagueStandings";
import ComparePage from "../features/compare/pages/ComparePage";

/** Muestra la query actual para comprobar qué guarda la URL. */
const Search = () => <output data-testid="search">{useLocation().search}</output>;

describe("las selecciones del usuario se guardan en la URL", () => {
  it("player list: the goalkeeper filter survives opening a profile and going back", async () => {
    render(
      <Routes>
        <Route path="/player" element={<><FasPlayersDirectory /><Search /><Link to="/profile">open</Link></>} />
        <Route path="/profile" element={<Link to={-1}>back</Link>} />
      </Routes>,
      { route: "/player" },
    );
    const pos = await screen.findByLabelText("Position", {}, { timeout: 8000 });
    fireEvent.change(pos, { target: { value: "GK" } });
    expect(screen.getByTestId("search")).toHaveTextContent("pos=GK");
    expect([...document.querySelectorAll(".player-grid .pt-pos, .player-grid [class*='pos']")].every((el) => /GK|—|^$/.test(el.textContent))).toBe(true);
    fireEvent.click(screen.getByText("open"));
    fireEvent.click(await screen.findByText("back"));
    expect(await screen.findByLabelText("Position")).toHaveValue("GK");
  });

  it("player list: opening a link with filters shows the same filtered list", async () => {
    render(<FasPlayersDirectory />, { route: "/player?pos=GK&gender=women" });
    expect(await screen.findByLabelText("Position", {}, { timeout: 8000 })).toHaveValue("GK");
    expect(screen.getAllByRole("button", { pressed: true }).map((b) => b.textContent).join(" ")).toMatch(/wom/i);
  });

  it("league standings: a historical season is kept in the URL and reopened", async () => {
    const { unmount } = render(<><LeagueStandings iso="GH" leagueId="gh-d1" countrySlug="ghana" /><Search /></>, { route: "/country/ghana/league/gh-d1" });
    fireEvent.click(await screen.findByRole("tab", { name: /2025–26/ }));
    expect(screen.getByTestId("search")).toHaveTextContent("season=2025");
    unmount();
    render(<LeagueStandings iso="GH" leagueId="gh-d1" countrySlug="ghana" />, { route: "/country/ghana/league/gh-d1?season=2025%E2%80%9326" });
    expect(await screen.findByRole("tab", { name: /2025–26/, selected: true })).toBeInTheDocument();
  });

  it("compare: the URL always names both players, so a shared link opens the same comparison", async () => {
    render(<><ComparePage /><Search /></>, { route: "/compare?a=Solomon%20Agbasi" });
    await waitFor(() => expect(screen.getByTestId("search").textContent).toMatch(/a=GH%7CHearts\+of\+Oak%7CSolomon\+Agbasi&b=/), { timeout: 8000 });
  });
});
