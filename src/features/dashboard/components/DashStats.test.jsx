import { describe, it, expect } from "vitest";
import { render, screen } from "../../../test/test-utils";
import DashStats from "./DashStats";

const items = [
  { value: "24", label: "Appearances" },
  { value: "11", label: "Goals", variant: "gold" },
];

describe("DashStats", () => {
  it("renders a StatBox per item", () => {
    render(<DashStats items={items} />);
    expect(screen.getByText("24")).toBeInTheDocument();
    expect(screen.getByText("Appearances")).toBeInTheDocument();
    expect(screen.getByText("11")).toBeInTheDocument();
    expect(screen.getByText("Goals")).toBeInTheDocument();
  });

  it("caps the grid at 4 columns", () => {
    const six = Array.from({ length: 6 }, (_, i) => ({ value: i, label: `s${i}` }));
    const { container } = render(<DashStats items={six} />);
    expect(container.querySelector(".stat-grid")).toHaveStyle({ gridTemplateColumns: "repeat(4,1fr)" });
  });
});
