import { describe, it, expect } from "vitest";
import { render, screen } from "../../../test/test-utils";
import DashboardTopbar from "./DashboardTopbar";
import { authState } from "../../auth/config/authState";

describe("DashboardTopbar", () => {
  it("renders the title, subtitle and signed-in identity", () => {
    render(<DashboardTopbar title="Player Dashboard" subtitle="Manage your profile" />, {
      preloadedState: authState("player"),
    });
    expect(screen.getByRole("heading", { name: "Player Dashboard" })).toBeInTheDocument();
    expect(screen.getByText("Manage your profile")).toBeInTheDocument();
    expect(screen.getByText("Sadio Mané")).toBeInTheDocument();
  });

  it("offers a logout control", () => {
    render(<DashboardTopbar title="X" />, { preloadedState: authState("coach") });
    expect(screen.getByRole("button", { name: "Log out" })).toBeInTheDocument();
  });
});
