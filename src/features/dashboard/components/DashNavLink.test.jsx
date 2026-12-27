import { describe, it, expect } from "vitest";
import { render, screen } from "../../../test/test-utils";
import DashNavLink from "./DashNavLink";

describe("DashNavLink", () => {
  it("renders an anchor for in-page jumps", () => {
    render(<DashNavLink href="#stats" icon="trending-up">Statistics</DashNavLink>);
    const link = screen.getByRole("link", { name: /Statistics/ });
    expect(link).toHaveAttribute("href", "#stats");
    expect(link).toHaveClass("dash-nav-link");
  });

  it("renders a router link when `to` is set", () => {
    render(<DashNavLink to="/dashboard" icon="arrow-left">Back</DashNavLink>);
    expect(screen.getByRole("link", { name: /Back/ })).toHaveAttribute("href", "/dashboard");
  });

  it("appends a custom className", () => {
    render(<DashNavLink href="#x" className="dash-nav-foot">X</DashNavLink>);
    expect(screen.getByRole("link")).toHaveClass("dash-nav-foot");
  });
});
