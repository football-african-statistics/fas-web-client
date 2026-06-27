import { render, screen } from "../../../test/test-utils";
import { describe, it, expect } from "vitest";
import InternationalCompetitionsPage from "./InternationalCompetitionsPage";

describe("InternationalCompetitionsPage", () => {
  it("renders the page title", () => {
    render(<InternationalCompetitionsPage />);
    expect(screen.getByText("International Competitions")).toBeInTheDocument();
  });

  it("renders competition cards", () => {
    render(<InternationalCompetitionsPage />);
    // "AFCON 2025" appears in both a tab card and a content card title.
    expect(screen.getAllByText(/AFCON 2025/).length).toBeGreaterThan(0);
    expect(screen.getByText(/FIFA WC 2026 Qualifiers/)).toBeInTheDocument();
  });
});
