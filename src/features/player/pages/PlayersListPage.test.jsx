import { describe, it, expect, vi, afterEach } from "vitest";
import { Routes, Route } from "react-router-dom";
import { render, screen, waitFor } from "../../../test/test-utils";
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
  it("keeps the FAS directory design even when the API has players (no separate API table)", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.resolve({ ok: true, json: () => Promise.resolve({ data: mockData }) })),
    );

    renderAt("/player");

    await waitFor(() => expect(document.querySelectorAll(".player-tile").length).toBeGreaterThan(20), { timeout: 60000 });
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
  }, 90000);

  it("shows the FAS players (league squads and internationals abroad), each linked to its page", async () => {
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
