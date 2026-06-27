import { render, screen } from "../../../test/test-utils";
import { describe, it, expect } from "vitest";
import CafConfederationPage from "./CafConfederationPage";

describe("CafConfederationPage", () => {
  it("renders the page title", () => {
    render(<CafConfederationPage />);
    expect(screen.getByText(/CAF Confederation Cup 2024\/25/)).toBeInTheDocument();
  });

  it("renders the semi-final draw", () => {
    render(<CafConfederationPage />);
    expect(screen.getByText("Semi-Final Draw")).toBeInTheDocument();
    expect(screen.getByText(/USM Alger/)).toBeInTheDocument();
  });
});
