import { describe, it, expect } from "vitest";
import { render, screen } from "../../../test/test-utils";
import TopNav from "./LegacyTopNav";

describe("LegacyTopNav", () => {
  it("renders the brand logo linking home", () => {
    render(<TopNav />);
    // Nombre exacto "FAS" para no colisionar con el enlace "FAS TV".
    expect(screen.getByRole("link", { name: "FAS" })).toHaveAttribute("href", "/");
  });

  it("renders the primary nav links with hrefs", () => {
    render(<TopNav />);
    expect(screen.getByRole("link", { name: /^Home/ })).toHaveAttribute("href", "/");
    expect(screen.getAllByRole("link", { name: "Membership" })[0]).toHaveAttribute("href", "/membership");
    expect(screen.getAllByRole("link", { name: "FAQ" })[0]).toHaveAttribute("href", "/faq");
    expect(screen.getByRole("link", { name: /Terms/ })).toHaveAttribute("href", "/terms");
  });

  it("renders the auth actions (Log In links to /login)", () => {
    render(<TopNav />);
    expect(screen.getByRole("link", { name: "Log In" })).toHaveAttribute("href", "/login");
    expect(screen.getByRole("button", { name: "Subscribe" })).toBeInTheDocument();
  });

  it("shows the dashboard link when authenticated", () => {
    render(<TopNav />, {
      preloadedState: { auth: { user: { id: "u-player", name: "Test", role: "player" }, status: "idle", error: null } },
    });
    expect(screen.getByRole("link", { name: /My Dashboard/ })).toHaveAttribute("href", "/dashboard/player");
  });

  it("marks the active route", () => {
    render(<TopNav />, { route: "/membership" });
    expect(screen.getAllByRole("link", { name: "Membership" })[0]).toHaveClass("active");
  });

  it("exposes browse-platform dropdown links", () => {
    render(<TopNav />);
    expect(screen.getByRole("link", { name: /Leagues & Standings/ })).toHaveAttribute("href", "/leagues");
    expect(screen.getByRole("link", { name: /Coaches/ })).toHaveAttribute("href", "/coaches");
    expect(screen.getByRole("link", { name: /AFCON 2025/ })).toHaveAttribute("href", "/international/afcon");
  });
});
