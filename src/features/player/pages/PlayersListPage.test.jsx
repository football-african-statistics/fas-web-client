import { describe, it, expect, vi, afterEach } from "vitest";
import { Routes, Route } from "react-router-dom";
import { render, screen, userEvent, waitFor } from "../../../test/test-utils";
import PlayersListPage from "./PlayersListPage";
import PlayerPage from "./PlayerPage";

const mockData = {
  players: {
    items: [
      { id: "p1", firstName: "Sadio", lastName: "Mané", nationality: "Senegal", position: "Forward", shirtNumber: 10, teamId: "t1", isActive: true },
      { id: "p2", firstName: "Achraf", lastName: "Hakimi", nationality: "Morocco", position: "Defender", shirtNumber: 2, teamId: null, isActive: false },
    ],
    meta: { total: 2, page: 1, limit: 20, totalPages: 1, hasNextPage: false, hasPreviousPage: false },
  },
  teams: { items: [{ id: "t1", name: "Al Nassr" }], meta: { total: 1 } },
  player: { id: "p1", firstName: "Sadio", lastName: "Mané", nationality: "Senegal", position: "Forward", shirtNumber: 10, teamId: "t1", isActive: true },
};

const renderAt = (route) =>
  render(
    <Routes>
      <Route path="/player" element={<PlayersListPage />} />
      <Route path="/player/:id" element={<PlayerPage />} />
    </Routes>,
    { route },
  );

afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

describe("PlayersListPage", () => {
  it("lists players with position, nationality and club", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.resolve({ ok: true, json: () => Promise.resolve({ data: mockData }) })),
    );

    renderAt("/player");

    await waitFor(() => expect(screen.getByText("Sadio Mané")).toBeInTheDocument());
    expect(screen.getByText("Forward")).toBeInTheDocument();
    expect(screen.getByRole("cell", { name: "Senegal" })).toBeInTheDocument();
    expect(screen.getByRole("cell", { name: "Al Nassr" })).toBeInTheDocument();
    expect(screen.getByText("Achraf Hakimi")).toBeInTheDocument();
    expect(screen.getByText(/free agent/i)).toBeInTheDocument();
  });

  it("navigates to the player's detail panel when a row is clicked", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.resolve({ ok: true, json: () => Promise.resolve({ data: mockData }) })),
    );

    renderAt("/player");

    await waitFor(() => expect(screen.getByText("Sadio Mané")).toBeInTheDocument());
    await userEvent.click(screen.getByText("Sadio Mané"));

    await waitFor(() => expect(screen.getByText("Player Profile")).toBeInTheDocument());
  });

  it("shows the FAS players (league squads and internationals abroad) while the API has none", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() =>
        Promise.resolve({
          ok: true,
          json: () =>
            Promise.resolve({ data: { players: { items: [], meta: { total: 0, page: 1, limit: 20, totalPages: 1, hasNextPage: false, hasPreviousPage: false } }, teams: { items: [], meta: { total: 0 } } } }),
        }),
      ),
    );

    renderAt("/player");

    await waitFor(() => expect(document.querySelectorAll(".player-tile").length).toBeGreaterThan(20), { timeout: 60000 });
    expect(document.querySelector(".player-tile").getAttribute("href")).toMatch(/\/player\//);
    expect(screen.queryByText(/no players listed yet/i)).not.toBeInTheDocument();
  }, 90000);
});
