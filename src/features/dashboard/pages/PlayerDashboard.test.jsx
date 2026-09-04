import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, act, makeStore, waitFor } from "../../../test/test-utils";
import PlayerDashboard from "./PlayerDashboard";
import { authState } from "../../auth/config/authState";
import { addPlayer } from "../../../app/slices/dataSlice";
import { setLinkedPlayerId } from "../../../lib/myPlayerLink";

afterEach(() => {
  localStorage.removeItem("fas.myPlayer");
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

describe("PlayerDashboard", () => {
  it("shows the club/league/country the player was registered to (seed link)", () => {
    render(<PlayerDashboard />, { preloadedState: authState("player") });
    expect(screen.getByRole("heading", { name: /My Club/ })).toBeInTheDocument();
    expect(screen.getAllByText(/Al Ahly SC/).length).toBeGreaterThan(0);
    expect(screen.getByText("Egyptian Premier League")).toBeInTheDocument();
  });

  it("reflects a player a club registers for this account in real time", () => {
    const rookie = { id: "u-r", name: "Rookie", role: "player", email: "rookie@fas.africa", org: "Trial", avatar: "⚽" };
    const store = makeStore(authState(rookie));
    render(<PlayerDashboard />, { store });
    expect(screen.getByText(/No club has registered you yet/)).toBeInTheDocument();

    act(() => {
      store.dispatch(addPlayer({ name: "Rookie", clubId: "ahly", position: "MF", number: 8, accountEmail: "rookie@fas.africa" }));
    });
    expect(screen.getAllByText(/Al Ahly SC/).length).toBeGreaterThan(0);
  });

  it("renders the player header and sections", () => {
    render(<PlayerDashboard />, { preloadedState: authState("player") });
    expect(screen.getByRole("heading", { name: "Player Dashboard" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /Statistics/ })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /Subscription/ })).toBeInTheDocument();
  });

  it("exposes the player's permitted actions", () => {
    render(<PlayerDashboard />, { preloadedState: authState("player") });
    expect(screen.getByRole("button", { name: "Edit profile" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Update stats" })).toBeInTheDocument();
  });

  it("shows a prompt to link a real profile when none is linked yet", () => {
    render(<PlayerDashboard />, { preloadedState: authState("player") });
    expect(screen.getByText(/haven't linked your real player profile/i)).toBeInTheDocument();
  });

  it("shows the real player's full data once linked via myPlayerLink", async () => {
    setLinkedPlayerId("player@fas.africa", "p1");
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
                  preferredFoot: "Left",
                  isActive: true,
                  dataTier: "VERIFIED",
                  teamId: "t1",
                  createdAt: "2024-01-15T00:00:00.000Z",
                },
                teams: { items: [{ id: "t1", name: "Al Nassr", federationId: "f1", isNationalTeam: false, teamGender: "MALE" }], meta: { total: 1 } },
                federations: { items: [{ id: "f1", name: "Saudi Football Federation" }], meta: { total: 1 } },
              },
            }),
        }),
      ),
    );

    render(<PlayerDashboard />, { preloadedState: authState("player") });

    // "VERIFIED" (dataTier) and the real team name only render once the linked
    // player's real data has resolved — the mock fallback also shows "Sadio
    // Mané" (seed data), so that name alone isn't a reliable wait condition.
    await waitFor(() => expect(screen.getByText("VERIFIED")).toBeInTheDocument());
    expect(screen.queryByText(/haven't linked your real player profile/i)).not.toBeInTheDocument();
    expect(screen.getAllByText("Sadio Mané").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Al Nassr").length).toBeGreaterThan(0);
    expect(screen.getByText("Saudi Football Federation")).toBeInTheDocument();
  });
});
