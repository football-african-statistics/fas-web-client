import { describe, it, expect } from "vitest";
import { render, screen, act, makeStore } from "../../../test/test-utils";
import PlayerDashboard from "./PlayerDashboard";
import { authState } from "../../auth/config/authState";
import { addPlayer } from "../../../app/slices/dataSlice";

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
});
