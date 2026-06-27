import { render, screen } from "../../../test/test-utils";
import { describe, it, expect } from "vitest";
import AfconPage from "./AfconPage";

describe("AfconPage", () => {
  it("renders the page title", () => {
    render(<AfconPage />);
    expect(screen.getByText(/AFCON 2025/)).toBeInTheDocument();
  });

  it("renders group tables", () => {
    render(<AfconPage />);
    expect(screen.getByText("Group A")).toBeInTheDocument();
    expect(screen.getByText("Group C")).toBeInTheDocument();
  });
});
