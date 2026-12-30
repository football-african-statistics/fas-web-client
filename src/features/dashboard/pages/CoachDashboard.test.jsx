import { describe, it, expect } from "vitest";
import { render, screen } from "../../../test/test-utils";
import CoachDashboard from "./CoachDashboard";
import { authState } from "../../auth/config/authState";

describe("CoachDashboard", () => {
  it("renders the coach header and squad section", () => {
    render(<CoachDashboard />, { preloadedState: authState("coach") });
    expect(screen.getByRole("heading", { name: "Coach Dashboard" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /Squad/ })).toBeInTheDocument();
  });

  it("shows an empty state without a linked coach profile (no demo squad)", () => {
    render(<CoachDashboard />, { preloadedState: authState("coach") });
    expect(screen.getByText(/No coach profile is linked/i)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Add player" })).not.toBeInTheDocument();
  });
});
