import { describe, it, expect, vi, afterEach } from "vitest";
import { Routes, Route } from "react-router-dom";
import { render, screen, userEvent, waitFor } from "../../../test/test-utils";
import PlayerPage from "./PlayerPage";
import { authState } from "../../auth/config/authState";
import { getLinkedPlayerId } from "../../../lib/myPlayerLink";

const renderAt = (route, options) =>
  render(
    <Routes>
      <Route path="/player/:id" element={<PlayerPage />} />
      <Route path="/dashboard/player" element={<div>Dashboard landed</div>} />
    </Routes>,
    { route, ...options },
  );

const stubPlayerFetch = () =>
  vi.stubGlobal(
    "fetch",
    vi.fn(() =>
      Promise.resolve({
        ok: true,
        json: () =>
          Promise.resolve({
            data: {
              player: {
                id: "p1",
                firstName: "Sadio",
                lastName: "Mané",
                nationality: "Senegal",
                position: "Forward",
                shirtNumber: 10,
                heightCm: 175,
                weightKg: 69,
                preferredFoot: "Right",
                isActive: true,
                teamId: "t1",
              },
              teams: { items: [{ id: "t1", name: "Al Nassr" }], meta: { total: 1 } },
            },
          }),
      }),
    ),
  );

afterEach(() => {
  localStorage.removeItem("fas.myPlayer");
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

describe("PlayerPage", () => {
  it("renders the player profile sections for the id in the route", async () => {
    stubPlayerFetch();

    renderAt("/player/p1");

    // "Sadio Mané" appears twice: the hero name and the profile card's "Full Name" row.
    await waitFor(() => expect(screen.getAllByText("Sadio Mané").length).toBeGreaterThan(0));
    expect(screen.getByText("Player Profile")).toBeInTheDocument();
    expect(screen.getByText(/Match Log/)).toBeInTheDocument();
    expect(screen.getAllByText("Al Nassr").length).toBeGreaterThan(0);
  });

  it("shows a not-found state with a link back to the list when the player doesn't resolve", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() =>
        Promise.resolve({ ok: false, status: 500, json: () => Promise.resolve({}) }),
      ),
    );

    renderAt("/player/unknown");

    await waitFor(() => expect(screen.getByText(/not found/i)).toBeInTheDocument());
    expect(screen.getByRole("link", { name: /back to players/i })).toHaveAttribute("href", "/player");
  });

  it("hides the 'use as my profile' action for anonymous visitors", async () => {
    stubPlayerFetch();
    renderAt("/player/p1");

    await waitFor(() => expect(screen.getByText("Player Profile")).toBeInTheDocument());
    expect(screen.queryByRole("button", { name: /use as my profile/i })).not.toBeInTheDocument();
  });

  it("lets a player-role user claim this player and jump to their dashboard", async () => {
    stubPlayerFetch();
    renderAt("/player/p1", { preloadedState: authState("player") });

    await waitFor(() => expect(screen.getByText("Player Profile")).toBeInTheDocument());
    await userEvent.click(screen.getByRole("button", { name: /use as my profile/i }));

    expect(getLinkedPlayerId("player@fas.africa")).toBe("p1");
    await waitFor(() => expect(screen.getByText("Dashboard landed")).toBeInTheDocument());
  });
});
