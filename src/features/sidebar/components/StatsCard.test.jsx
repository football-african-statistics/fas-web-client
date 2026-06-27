import { describe, it, expect } from "vitest";
import { render, screen } from "../../../test/test-utils";
import StatsCard from "./StatsCard";

describe("StatsCard", () => {
  it("renders all four platform stats with their labels and values", () => {
    render(<StatsCard />);

    const pairs = [
      ["Countries", "54"],
      ["Clubs", "1,240+"],
      ["Players", "48K+"],
      ["Comps.", "320"],
    ];

    for (const [label, value] of pairs) {
      expect(screen.getByText(label)).toBeInTheDocument();
      expect(screen.getByText(value)).toBeInTheDocument();
    }
  });
});
