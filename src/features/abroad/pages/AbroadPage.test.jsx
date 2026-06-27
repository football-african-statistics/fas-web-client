import { render, screen } from "../../../test/test-utils";
import { describe, it, expect } from "vitest";
import AbroadPage from "./AbroadPage";

describe("AbroadPage", () => {
  it("renders the hero title", () => {
    render(<AbroadPage />);
    expect(screen.getByText(/African Players Abroad/)).toBeInTheDocument();
  });

  it("renders the top nations and leagues sections", () => {
    render(<AbroadPage />);
    expect(screen.getByText("Top Nations (Players Abroad)")).toBeInTheDocument();
    expect(screen.getByText("Top Leagues (Most Africans)")).toBeInTheDocument();
  });
});
