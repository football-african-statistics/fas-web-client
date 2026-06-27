import { render, screen } from "../../../test/test-utils";
import { describe, it, expect } from "vitest";
import TermsPage from "./TermsPage";

describe("TermsPage", () => {
  it("renders the page heading", () => {
    render(<TermsPage />);
    expect(screen.getByText(/Terms & Conditions/)).toBeInTheDocument();
  });

  it("renders section titles", () => {
    render(<TermsPage />);
    expect(screen.getByText("1. Acceptance of Terms")).toBeInTheDocument();
    expect(screen.getByText("2. Use of Data & Content")).toBeInTheDocument();
  });
});
