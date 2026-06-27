import { describe, it, expect } from "vitest";
import { Routes, Route } from "react-router-dom";
import { render, screen } from "../../../test/test-utils";
import DashboardIndex from "./DashboardIndex";
import { authState } from "../../auth/config/authState";

const tree = (
  <Routes>
    <Route path="/dashboard" element={<DashboardIndex />} />
    <Route path="/dashboard/player" element={<p>Player home</p>} />
    <Route path="/internal/control" element={<p>Admin home</p>} />
  </Routes>
);

describe("DashboardIndex", () => {
  it("forwards a player to their dashboard", () => {
    render(tree, { route: "/dashboard", preloadedState: authState("player") });
    expect(screen.getByText("Player home")).toBeInTheDocument();
  });

  it("forwards the admin to the control panel", () => {
    render(tree, { route: "/dashboard", preloadedState: authState("platform_admin") });
    expect(screen.getByText("Admin home")).toBeInTheDocument();
  });
});
