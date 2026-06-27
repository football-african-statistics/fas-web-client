import { render, screen } from "../../../test/test-utils";
import { describe, it, expect } from "vitest";
import MembershipPage from "./MembershipPage";

describe("MembershipPage", () => {
  it("renders the hero title and subtitle", () => {
    render(<MembershipPage />);
    expect(screen.getByText("Membership Plans")).toBeInTheDocument();
    expect(
      screen.getByText(/One-off annual payment/)
    ).toBeInTheDocument();
  });

  it("renders tier labels", () => {
    render(<MembershipPage />);
    expect(screen.getByText(/Enterprise Tier/)).toBeInTheDocument();
    expect(screen.getByText(/Quick Comparison/)).toBeInTheDocument();
  });
});
