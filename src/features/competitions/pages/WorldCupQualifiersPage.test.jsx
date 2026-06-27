import { render, screen } from "../../../test/test-utils";
import { describe, it, expect } from "vitest";
import WorldCupQualifiersPage from "./WorldCupQualifiersPage";

describe("WorldCupQualifiersPage", () => {
  it("renders the page title", () => {
    render(<WorldCupQualifiersPage />);
    expect(screen.getByText(/FIFA World Cup 2026 — CAF Qualifiers/)).toBeInTheDocument();
  });

  it("renders group tables", () => {
    render(<WorldCupQualifiersPage />);
    expect(screen.getByText("Group A")).toBeInTheDocument();
    expect(screen.getByText("Group C")).toBeInTheDocument();
  });
});
