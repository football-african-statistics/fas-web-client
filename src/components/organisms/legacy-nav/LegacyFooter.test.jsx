import { describe, it, expect } from "vitest";
import { render, screen } from "../../../test/test-utils";
import Footer from "./LegacyFooter";

describe("LegacyFooter", () => {
  it("renders the platform / copyright line", () => {
    render(<Footer />);
    expect(
      screen.getByText(/Football African Statistics/i),
    ).toBeInTheDocument();
  });

  it("renders the footer navigation links with correct hrefs", () => {
    render(<Footer />);
    const expected = {
      Home: "/",
      Membership: "/membership",
      Transfers: "/transfers",
      News: "/news",
      Support: "/support",
      FAQ: "/faq",
      "Terms & Conditions": "/terms",
    };

    for (const [label, href] of Object.entries(expected)) {
      expect(screen.getByRole("link", { name: label })).toHaveAttribute(
        "href",
        href,
      );
    }
  });
});
