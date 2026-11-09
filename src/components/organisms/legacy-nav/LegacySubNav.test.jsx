import { describe, it, expect } from "vitest";
import { render, screen } from "../../../test/test-utils";
import SubNav from "./LegacySubNav";

describe("LegacySubNav", () => {
  it("renders the Explore label", () => {
    render(<SubNav />);
    expect(screen.getByText("Explore")).toBeInTheDocument();
  });

  it("renders the section links with hrefs", () => {
    render(<SubNav />);
    expect(screen.getByRole("link", { name: /African Players Abroad/ })).toHaveAttribute("href", "/abroad");
    expect(screen.getByRole("link", { name: "News" })).toHaveAttribute("href", "/news");
    expect(screen.getByRole("link", { name: "Market Value" })).toHaveAttribute("href", "/market-value");
    expect(screen.getByRole("link", { name: "National Team Squad" })).toHaveAttribute("href", "/national-teams");
  });

  it("marks the active section", () => {
    render(<SubNav />, { route: "/news" });
    expect(screen.getByRole("link", { name: "News" })).toHaveClass("active");
  });
});
