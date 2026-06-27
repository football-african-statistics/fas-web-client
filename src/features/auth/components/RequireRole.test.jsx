import { describe, it, expect } from "vitest";
import { Routes, Route } from "react-router-dom";
import { render, screen } from "../../../test/test-utils";
import RequireRole from "./RequireRole";
import { ROLES } from "../config/roles";
import { authState } from "../config/authState";

const tree = (
  <Routes>
    <Route path="/login" element={<p>Login page</p>} />
    <Route path="/" element={<p>Public home</p>} />
    <Route path="/dashboard/player" element={<p>Player home</p>} />
    <Route
      path="/internal/control"
      element={<RequireRole roles={ROLES.PLATFORM_ADMIN} redirectTo="/"><p>Admin panel</p></RequireRole>}
    />
    <Route
      path="/dashboard/club"
      element={<RequireRole roles={ROLES.CLUB}><p>Club panel</p></RequireRole>}
    />
  </Routes>
);

describe("RequireRole", () => {
  it("renders for the matching role", () => {
    render(tree, { route: "/internal/control", preloadedState: authState("platform_admin") });
    expect(screen.getByText("Admin panel")).toBeInTheDocument();
  });

  it("silently redirects a wrong role to redirectTo (hidden admin → home)", () => {
    render(tree, { route: "/internal/control", preloadedState: authState("player") });
    expect(screen.queryByText("Admin panel")).not.toBeInTheDocument();
    expect(screen.getByText("Public home")).toBeInTheDocument();
  });

  it("redirects a wrong role to its own dashboard home by default", () => {
    render(tree, { route: "/dashboard/club", preloadedState: authState("player") });
    expect(screen.queryByText("Club panel")).not.toBeInTheDocument();
    expect(screen.getByText("Player home")).toBeInTheDocument();
  });

  it("redirects to /login when signed out", () => {
    render(tree, { route: "/dashboard/club", preloadedState: authState(null) });
    expect(screen.getByText("Login page")).toBeInTheDocument();
  });
});
