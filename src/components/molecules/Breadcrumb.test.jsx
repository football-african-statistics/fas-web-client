import { describe, it, expect } from "vitest";
import { render, screen } from "../../test/test-utils";
import Breadcrumb from "./Breadcrumb";

const items = [
  { label: "🇨🇲 Cameroon", to: "/country" },
  { label: "MTN Elite One" },
  { label: "Standings" },
];

describe("Breadcrumb", () => {
  it("renders all items", () => {
    render(<Breadcrumb items={items} />);
    expect(screen.getByText("🇨🇲 Cameroon")).toBeInTheDocument();
    expect(screen.getByText("MTN Elite One")).toBeInTheDocument();
    expect(screen.getByText("Standings")).toBeInTheDocument();
  });

  it("renders items with `to` as links", () => {
    render(<Breadcrumb items={items} />);
    expect(screen.getByRole("link", { name: "🇨🇲 Cameroon" })).toHaveAttribute("href", "/country");
  });

  it("marks the last item active", () => {
    render(<Breadcrumb items={items} />);
    expect(screen.getByText("Standings")).toHaveClass("bc-item", "active");
  });
});
