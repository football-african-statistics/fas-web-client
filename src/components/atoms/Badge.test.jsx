import { describe, it, expect } from "vitest";
import { render, screen } from "../../test/test-utils";
import Badge from "./Badge";

describe("Badge", () => {
  it("renders its children", () => {
    render(<Badge>Active</Badge>);
    expect(screen.getByText("Active")).toBeInTheDocument();
  });

  it("applies the green variant class by default", () => {
    render(<Badge>Default</Badge>);
    expect(screen.getByText("Default")).toHaveClass("badge", "bg");
  });

  it("maps each variant to its design-system class", () => {
    const cases = [
      ["gold", "bgold"],
      ["blue", "bblue"],
      ["red", "bred"],
      ["dim", "bdim"],
    ];
    for (const [variant, cls] of cases) {
      const { unmount } = render(<Badge variant={variant}>{variant}</Badge>);
      expect(screen.getByText(variant)).toHaveClass(cls);
      unmount();
    }
  });

  it("appends a custom className", () => {
    render(<Badge className="extra">x</Badge>);
    expect(screen.getByText("x")).toHaveClass("extra");
  });
});
