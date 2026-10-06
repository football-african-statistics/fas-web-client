import { describe, it, expect } from "vitest";
import { render, screen } from "../../test/test-utils";
import SubNav from "./SubNav";
import { sectionOf } from "./navSections";

describe("sectionOf", () => {
  it("assigns every page to its section", () => {
    expect(sectionOf("/international/afcon")).toBe("competitions");
    expect(sectionOf("/country/egypt")).toBe("competitions");
    expect(sectionOf("/country/egypt/club/al-ahly")).toBe("teams");
    expect(sectionOf("/country/egypt/club/al-ahly/player/x")).toBe("players");
    expect(sectionOf("/country/egypt/club/al-ahly/match/1")).toBe("data");
    expect(sectionOf("/national-teams/MA/player/achraf-hakimi")).toBe("players");
    expect(sectionOf("/national-teams/MA")).toBe("teams");
    expect(sectionOf("/referees/fifa/cd/x")).toBe("players");
    expect(sectionOf("/transfers")).toBe("data");
    expect(sectionOf("/news/abc")).toBe("news");
    expect(sectionOf("/")).toBeNull();
    expect(sectionOf("/support")).toBeNull();
  });
});

describe("SubNav", () => {
  it("shows the options of the current section with the active one marked", () => {
    render(<SubNav />, { route: "/market-value" });
    expect(screen.getByText("Data", { selector: ".subnav-label" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Transfers" })).toHaveAttribute("href", "/transfers");
    expect(screen.getByRole("link", { name: "Market value" })).toHaveClass("active");
  });

  it("tells the men's and women's national teams apart", () => {
    render(<SubNav />, { route: "/national-teams?gender=women" });
    expect(screen.getByRole("link", { name: "Women's national teams" })).toHaveClass("active");
    expect(screen.getByRole("link", { name: "National teams" })).not.toHaveClass("active");
  });

  it("is hidden outside the five sections", () => {
    const { container } = render(<SubNav />, { route: "/support" });
    expect(container.querySelector(".subnav")).toBeNull();
  });
});

describe("SubNav (competitions)", () => {
  it("shows the short list and marks national-team competitions", () => {
    render(<SubNav />, { route: "/international/afcon" });
    expect([...document.querySelectorAll(".subnav-link")].map((a) => a.textContent)).toEqual(["Countries map", "All leagues", "National teams", "Clubs", "Women's football", "All competitions"]);
    expect(screen.getByRole("link", { name: "National teams" })).toHaveClass("active");
  });

  it("marks club competitions and the country pages", () => {
    const { unmount } = render(<SubNav />, { route: "/international/caf-cl" });
    expect(screen.getByRole("link", { name: "Clubs" })).toHaveClass("active");
    unmount();
    render(<SubNav />, { route: "/country/egypt" });
    expect(screen.getByRole("link", { name: "All leagues" })).toHaveClass("active");
  });
});
