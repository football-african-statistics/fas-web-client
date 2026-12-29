import { describe, it, expect } from "vitest";
import { render, screen } from "../../../test/test-utils";
import ClubDashboard from "./ClubDashboard";
import { authState } from "../../auth/config/authState";

describe("ClubDashboard", () => {
  it("renders the club header and roster section", () => {
    render(<ClubDashboard />, { preloadedState: authState("club") });
    expect(screen.getByRole("heading", { name: "Club Dashboard" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /Roster/ })).toBeInTheDocument();
  });

  it("shows an empty state without a linked team (no demo club)", async () => {
    render(<ClubDashboard />, { preloadedState: authState("club") });
    expect(await screen.findByText(/No club is linked/i)).toBeInTheDocument();
    expect(screen.queryByText("Sadio Mané")).not.toBeInTheDocument();
  });
});
