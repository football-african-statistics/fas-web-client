import { describe, it, expect } from "vitest";
import { render, screen } from "../../../test/test-utils";
import ClubDashboard from "./ClubDashboard";
import { authState } from "../../auth/config/authState";

describe("ClubDashboard", () => {
  it("renders the club header and transfer section", () => {
    render(<ClubDashboard />, { preloadedState: authState("club") });
    expect(screen.getByRole("heading", { name: "Club Dashboard" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /Transfers/ })).toBeInTheDocument();
  });

  it("shows the club's own club, league and registered players", () => {
    render(<ClubDashboard />, { preloadedState: authState("club") });
    // club@fas.africa owns Al Ahly SC (seed) in the Egyptian Premier League
    expect(screen.getAllByText(/Al Ahly SC/).length).toBeGreaterThan(0);
    expect(screen.getByText("Sadio Mané")).toBeInTheDocument();
  });

  it("exposes roster and transfer actions for the club", () => {
    render(<ClubDashboard />, { preloadedState: authState("club") });
    expect(screen.getByRole("button", { name: "Add player" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "New transfer" })).toBeInTheDocument();
  });
});
