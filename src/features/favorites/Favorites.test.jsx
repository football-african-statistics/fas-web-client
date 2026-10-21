import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { Routes, Route } from "react-router-dom";
import { render, screen, within, userEvent } from "../../test/test-utils";
import { makeStore } from "../../app/store/makeStore";
import FavoriteStar from "./components/FavoriteStar";
import FavoritesLink from "./components/FavoritesLink";
import FavoritesPage from "./pages/FavoritesPage";
import LeaguePlayerPage from "../player/pages/LeaguePlayerPage";
import { playerPath } from "../player/data/playerProfile";

beforeEach(() => {
  localStorage.clear();
  vi.stubGlobal("fetch", vi.fn(() => Promise.resolve({ ok: false, status: 500, json: () => Promise.resolve({}) })));
});
afterEach(() => {
  vi.unstubAllGlobals();
});

const club = { kind: "club", refId: "/country/egypt/club/al-ahly", to: "/country/egypt/club/al-ahly", label: "Al Ahly", sub: "Egyptian Premier League", iso: "EG" };
const coach = { kind: "coach", refId: "/coaches/eg/al-ahly", to: "/coaches/eg/al-ahly", label: "José Riveiro", sub: "Al Ahly", iso: "EG" };

describe("favourites", () => {
  it("adds and removes with the star, without an account", async () => {
    const user = userEvent.setup();
    const { store } = render(<><FavoriteStar {...club} /><FavoritesLink /></>);
    const star = screen.getByRole("button", { name: "Add Al Ahly to favourites" });
    expect(star).toHaveAttribute("aria-pressed", "false");
    await user.click(star);
    expect(screen.getByRole("button", { name: "Remove Al Ahly from favourites" })).toHaveAttribute("aria-pressed", "true");
    expect(store.getState().data.favorites.find((f) => f.refId === club.refId)).toMatchObject({ userEmail: null, kind: "club", to: club.to });
    expect(screen.getByRole("link", { name: "Favourites (1)" })).toHaveAttribute("href", "/favorites");
    await user.click(screen.getByRole("button", { name: "Remove Al Ahly from favourites" }));
    expect(store.getState().data.favorites.some((f) => f.refId === club.refId)).toBe(false);
    expect(screen.getByRole("link", { name: "Favourites" })).toBeInTheDocument();
  });

  it("lists favourites by type with a link to each page, and removes them from the list", async () => {
    const user = userEvent.setup();
    const store = makeStore();
    render(<><FavoriteStar {...club} /><FavoriteStar {...coach} /></>, { store });
    for (const b of screen.getAllByRole("button")) await user.click(b);
    render(<FavoritesPage />, { store });
    const clubs = screen.getByText("Clubs", { exact: false, selector: ".card-title" }).closest(".card");
    expect(within(clubs).getByRole("link", { name: "Al Ahly" })).toHaveAttribute("href", club.to);
    const coaches = screen.getByText("Coaches", { exact: false, selector: ".card-title" }).closest(".card");
    expect(within(coaches).getByRole("link", { name: "José Riveiro" })).toHaveAttribute("href", coach.to);
    await user.click(within(coaches).getByRole("button", { name: "Remove José Riveiro from favourites" }));
    expect(screen.queryByText("Coaches", { exact: false, selector: ".card-title" })).not.toBeInTheDocument();
  });

  it("says how to add favourites when there are none", () => {
    render(<FavoritesPage />);
    expect(screen.getByText(/You have no favourites yet/)).toBeInTheDocument();
  });

  it("puts the star next to the player's name in his header", async () => {
    const user = userEvent.setup();
    const path = playerPath("egypt", "Al Ahly", "Mohamed El Shenawy");
    const { store } = render(<Routes><Route path="/country/:slug/club/:club/player/:player" element={<LeaguePlayerPage />} /></Routes>, { route: path });
    const star = await screen.findByRole("button", { name: /^Add Mohamed El Shenawy to favourites/ });
    expect(star.closest(".ch-name")).toHaveTextContent("Mohamed El Shenawy");
    await user.click(star);
    expect(store.getState().data.favorites.at(-1)).toMatchObject({ kind: "player", to: path, sub: "Al Ahly", iso: "EG" });
  });
});
