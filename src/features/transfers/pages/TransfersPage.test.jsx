import { render, screen } from "../../../test/test-utils";
import { describe, it, expect } from "vitest";
import TransfersPage from "./TransfersPage";

describe("TransfersPage", () => {
  it("renders the hero title", () => {
    render(<TransfersPage />);
    expect(screen.getByText(/African Transfer Centre/)).toBeInTheDocument();
  });

  it("renders the transfer windows and biggest fees cards", () => {
    render(<TransfersPage />);
    expect(screen.getByText("Transfer Windows")).toBeInTheDocument();
    expect(screen.getByText("Biggest Fees — 2024/25")).toBeInTheDocument();
  });
});
