import { describe, it, expect } from "vitest";
import { render, screen } from "../../test/test-utils";
import TopNav from "./TopNav";
import { NAV_SECTIONS } from "./navSections";

describe("TopNav", () => {
  it("renders the brand logo linking home", () => {
    render(<TopNav />);
    expect(screen.getByRole("link", { name: "FAS" })).toHaveAttribute("href", "/");
  });

  it("shows the 4 sections and the direct buttons in the main bar", () => {
    render(<TopNav />);
    const top = [...document.querySelectorAll(".nav-items > .nav-item > .nav-link")].map((a) => a.textContent.trim());
    expect(top).toEqual(["Competitions", "Teams", "Players", "Data", "Transfers", "Market value", "News", "FAS TV", "FASCAST"]);
    // los botones directos no tienen desplegable
    for (const [name, href] of [["Transfers", "/transfers"], ["Market value", "/market-value"], ["News", "/news"], ["FAS TV", "/fas-tv"], ["FASCAST", "/fascast"]]) {
      const link = screen.getByRole("link", { name });
      expect(link).toHaveAttribute("href", href);
      expect(link.parentElement.querySelector(".dropdown")).toBeNull();
    }
    // Ayuda y legales salen de la barra principal (van al pie)
    expect(screen.queryByRole("link", { name: "FAQ" })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /Terms/ })).not.toBeInTheDocument();
  });

  it("groups the competitions in three columns and lists every option once", () => {
    render(<TopNav />);
    expect([...document.querySelectorAll(".dd-mega .dd-head")].map((h) => h.textContent)).toEqual(["National leagues", "National teams", "Clubs"]);
    expect(screen.getByRole("link", { name: /AFCON qualifiers/ })).toHaveAttribute("href", "/international/afcon-q");
    expect(screen.getAllByRole("link", { name: /CAF Champions League/ })).toHaveLength(1);
    const hrefs = NAV_SECTIONS.flatMap((s) => s.groups.flatMap((g) => g.items.filter((it) => it.to).map((it) => it.to)));
    expect(new Set(hrefs).size).toBe(hrefs.length);
    expect(hrefs).toHaveLength(27);
  });

  it("lists international players and national coaches, and FIFA / non-FIFA referees under Referees", () => {
    render(<TopNav />);
    expect(screen.getByRole("link", { name: /International players/ })).toHaveAttribute("href", "/international-players");
    expect(screen.getByRole("link", { name: /National team coaches/ })).toHaveAttribute("href", "/national-coaches");
    expect(screen.getByRole("link", { name: /^\S+ FIFA referees$/ })).toHaveClass("dd-child");
    expect(screen.getByRole("link", { name: /Non-FIFA referees/ })).toHaveAttribute("href", "/referees?type=national");
  });

  it("puts membership and log in on the right", () => {
    render(<TopNav />);
    expect(screen.getByRole("link", { name: "Membership" })).toHaveAttribute("href", "/membership");
    expect(screen.getByRole("link", { name: "Log In" })).toHaveAttribute("href", "/login");
  });

  it("shows the dashboard link when authenticated", () => {
    render(<TopNav />, {
      preloadedState: { auth: { user: { id: "u-player", name: "Test", role: "player" }, status: "idle", error: null } },
    });
    expect(screen.getByRole("link", { name: /My Dashboard/ })).toHaveAttribute("href", "/dashboard/player");
  });

  it("marks the section of the current page", () => {
    render(<TopNav />, { route: "/country/egypt/club/al-ahly/player/someone" });
    expect(document.querySelector(".nav-link.active").textContent.trim()).toBe("Players");
  });
});
