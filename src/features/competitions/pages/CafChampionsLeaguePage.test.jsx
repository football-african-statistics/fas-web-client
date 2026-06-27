import { render, screen } from "../../../test/test-utils";
import { describe, it, expect } from "vitest";
import CafChampionsLeaguePage from "./CafChampionsLeaguePage";

describe("CafChampionsLeaguePage", () => {
  it("renders the page title", () => {
    render(<CafChampionsLeaguePage />);
    expect(screen.getByText(/CAF Champions League 2024\/25/)).toBeInTheDocument();
  });

  it("renders draw and winners sections", () => {
    render(<CafChampionsLeaguePage />);
    expect(screen.getByText("Quarter-Final Draw")).toBeInTheDocument();
    expect(screen.getByText("Previous Winners")).toBeInTheDocument();
  });
});
