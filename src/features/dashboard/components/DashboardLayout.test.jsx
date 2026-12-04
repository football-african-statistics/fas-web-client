import { describe, it, expect } from "vitest";
import { Routes, Route } from "react-router-dom";
import { render, screen } from "../../../test/test-utils";
import DashboardLayout from "./DashboardLayout";
import { authState } from "../../auth/config/authState";

const renderShell = (role) =>
  render(
    <Routes>
      <Route element={<DashboardLayout />}>
        <Route index element={<p>Page body</p>} />
      </Route>
    </Routes>,
    { preloadedState: authState(role), route: "/" },
  );

describe("DashboardLayout", () => {
  it("renders the role sidebar and the routed page in the main area", () => {
    renderShell("player");
    expect(screen.getByRole("main")).toHaveTextContent("Page body");
    expect(screen.getByText("Player")).toBeInTheDocument(); // role tag from sidebar
  });

  it("renders admin sections for the platform admin", () => {
    renderShell("platform_admin");
    // Desde el panel por rutas, "User Management" es un grupo desplegable.
    expect(screen.getByRole("button", { name: /User Management/ })).toBeInTheDocument();
  });
});
