import { describe, it, expect } from "vitest";
import { render, screen, userEvent } from "../../../test/test-utils";
import DashboardSidebar from "./DashboardSidebar";
import { authState } from "../../auth/config/authState";

describe("DashboardSidebar", () => {
  it("lists the sections allowed for the role", () => {
    render(<DashboardSidebar />, { preloadedState: authState("player") });
    expect(screen.getByRole("link", { name: /Statistics/ })).toHaveAttribute("href", "#stats");
    expect(screen.getByRole("link", { name: /Media & Highlights/ })).toBeInTheDocument();
    expect(screen.getByText("Player")).toBeInTheDocument();
  });

  it("does not show sections the role lacks", () => {
    render(<DashboardSidebar />, { preloadedState: authState("player") });
    // transfers/roster belong to club/agent, not player
    expect(screen.queryByRole("link", { name: /Transfers/ })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /Roster/ })).not.toBeInTheDocument();
  });

  it("shows admin-only sections for the platform admin", async () => {
    render(<DashboardSidebar />, { preloadedState: authState("platform_admin") });
    // "User Management" es un grupo desplegable: se abre y muestra su ruta.
    const group = screen.getByRole("button", { name: /User Management/ });
    expect(group).toHaveAttribute("aria-expanded", "false");
    await userEvent.click(group);
    expect(screen.getByRole("link", { name: /User Management/ })).toHaveAttribute("href", "/internal/control/users/users");
    // Grupo sin sub-secciones: enlace plano a su propia página.
    expect(screen.getByRole("link", { name: /Ingest/ })).toBeInTheDocument();
  });

  it("always offers a way back to the platform", () => {
    render(<DashboardSidebar />, { preloadedState: authState("coach") });
    expect(screen.getByRole("link", { name: /Back to platform/ })).toHaveAttribute("href", "/");
  });
});
