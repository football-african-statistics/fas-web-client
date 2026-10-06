import { describe, it, expect } from "vitest";
import { render, screen } from "../../test/test-utils";
import Footer from "./Footer";

describe("Footer", () => {
  it("renders the platform / copyright line", () => {
    render(<Footer />);
    expect(screen.getByText(/Football African Statistics/i)).toBeInTheDocument();
  });

  it("links the five sections and the help and legal pages", () => {
    render(<Footer />);
    const expected = {
      Competitions: "/international",
      Teams: "/club",
      Players: "/player",
      Data: "/matches",
      News: "/news",
      Membership: "/membership",
      "Support & contact": "/support",
      FAQ: "/faq",
      "Terms & Conditions": "/terms",
    };
    for (const [label, href] of Object.entries(expected)) {
      expect(screen.getByRole("link", { name: label })).toHaveAttribute("href", href);
    }
  });
});
