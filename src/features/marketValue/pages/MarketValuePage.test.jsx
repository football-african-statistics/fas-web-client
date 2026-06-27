import { render, screen } from "../../../test/test-utils";
import { describe, it, expect } from "vitest";
import MarketValuePage from "./MarketValuePage";

describe("MarketValuePage", () => {
  it("renders the hero title", () => {
    render(<MarketValuePage />);
    expect(screen.getByText(/Market Value Rankings/)).toBeInTheDocument();
  });

  it("renders the most valuable players card", () => {
    render(<MarketValuePage />);
    expect(screen.getByText(/Most Valuable African Players/)).toBeInTheDocument();
    expect(screen.getByText("Victor Osimhen")).toBeInTheDocument();
  });
});
