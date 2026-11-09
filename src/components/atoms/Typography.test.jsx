import { describe, it, expect } from "vitest";
import { render, screen } from "../../test/test-utils";
import Typography from "./Typography";

describe("Typography", () => {
  it("renders a <p> by default with body styles", () => {
    render(<Typography>Hello</Typography>);
    const node = screen.getByText("Hello");
    expect(node.tagName).toBe("P");
    expect(node).toHaveClass("text-base");
  });

  it("renders the element passed via the `as` prop", () => {
    render(
      <Typography as="h1" variant="h1">
        Title
      </Typography>,
    );
    const node = screen.getByText("Title");
    expect(node.tagName).toBe("H1");
    expect(node).toHaveClass("text-4xl", "font-bold");
  });

  it("applies the variant styles", () => {
    render(<Typography variant="caption">caption</Typography>);
    expect(screen.getByText("caption")).toHaveClass("text-xs", "text-[color:var(--text3)]");
  });

  it("appends a custom className", () => {
    render(<Typography className="text-center">centered</Typography>);
    expect(screen.getByText("centered")).toHaveClass("text-center");
  });
});
