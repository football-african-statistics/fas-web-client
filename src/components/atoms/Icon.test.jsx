import { describe, it, expect } from "vitest";
import { render } from "../../test/test-utils";
import Icon from "./Icon";

describe("Icon", () => {
  it("renders an svg for a known icon name", () => {
    const { container } = render(<Icon name="search" />);
    expect(container.querySelector("svg")).toBeInTheDocument();
  });

  it("renders nothing inside the span for an unknown icon name", () => {
    const { container } = render(<Icon name="does-not-exist" />);
    expect(container.querySelector("svg")).toBeNull();
  });

  it("applies the className to the wrapping span", () => {
    const { container } = render(
      <Icon name="chevron-down" className="text-white/30" />,
    );
    expect(container.querySelector("span")).toHaveClass("text-white/30");
  });

  it("renders each supported icon", () => {
    for (const name of ["chevron-down", "search", "arrow-right"]) {
      const { container } = render(<Icon name={name} />);
      expect(container.querySelector("svg")).toBeInTheDocument();
    }
  });
});
