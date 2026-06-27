import { describe, it, expect } from "vitest";
import { render, screen } from "../../../test/test-utils";
import GroupTable from "./GroupTable";

const teams = [
  { name: "🇸🇳 Senegal", p: 3, pts: 9, hl: true },
  { name: "🇨🇲 Cameroon", p: 3, pts: 4 },
];

describe("GroupTable", () => {
  it("renders the group title", () => {
    render(<GroupTable title="Group C" teams={teams} />);
    expect(screen.getByText("Group C")).toBeInTheDocument();
  });

  it("renders each team with played and points", () => {
    render(<GroupTable title="Group C" teams={teams} />);
    expect(screen.getByText("🇸🇳 Senegal")).toBeInTheDocument();
    expect(screen.getByText("🇨🇲 Cameroon")).toBeInTheDocument();
    expect(screen.getByText("9")).toBeInTheDocument();
    expect(screen.getByText("4")).toBeInTheDocument();
  });

  it("highlights the qualifying row", () => {
    const { container } = render(<GroupTable title="Group C" teams={teams} />);
    expect(container.querySelector("tr.hl")).toBeInTheDocument();
  });
});
