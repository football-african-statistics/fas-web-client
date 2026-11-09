import { describe, it, expect } from "vitest";
import { render, screen } from "../../../test/test-utils";
import AdminDashboard from "./AdminDashboard";
import { authState } from "../../auth/config/authState";

describe("AdminDashboard (overview)", () => {
  const renderPage = () =>
    render(<AdminDashboard />, { preloadedState: authState("platform_admin") });

  it("renders the control center overview", () => {
    renderPage();
    expect(screen.getByRole("heading", { name: /Platform Control/ })).toBeInTheDocument();
  });

  it("shows quick links to the admin domains (first CRUD of each group)", () => {
    renderPage();
    // Cada tarjeta de dominio enlaza al primer CRUD de su grupo.
    expect(screen.getByRole("link", { name: /Geography/ })).toHaveAttribute(
      "href",
      "/internal/control/geography/continents",
    );
    expect(screen.getByRole("link", { name: /Matches/ })).toHaveAttribute(
      "href",
      "/internal/control/matches/fixtures",
    );
  });
});
