import { render, screen } from "../../../test/test-utils";
import { describe, it, expect } from "vitest";
import ChanPage from "./ChanPage";

describe("ChanPage", () => {
  it("renders the page title", () => {
    render(<ChanPage />);
    expect(screen.getByText(/Championship of African Nations/)).toBeInTheDocument();
  });

  it("renders the final results card", () => {
    render(<ChanPage />);
    expect(screen.getByText(/CHAN 2024 — Final Results/)).toBeInTheDocument();
    expect(screen.getByText("Top Scorer")).toBeInTheDocument();
  });
});
