import { describe, it, expect } from "vitest";
import { render } from "../../test/test-utils";
import Icon, { IconText } from "./Icon";

describe("Icon", () => {
  it("renders an svg for a semantic icon name", () => {
    const { container } = render(<Icon name="search" />);
    expect(container.querySelector("svg")).toBeInTheDocument();
  });

  it("keeps the 3 original icons", () => {
    for (const name of ["chevron-down", "search", "arrow-right"]) {
      const { container } = render(<Icon name={name} />);
      expect(container.querySelector("svg")).toBeInTheDocument();
    }
  });

  it("renders the new semantic admin icons", () => {
    for (const name of ["globe", "users", "trophy", "credit-card", "bar-chart-3", "user", "shield"]) {
      const { container } = render(<Icon name={name} />);
      expect(container.querySelector("svg")).toBeInTheDocument();
    }
  });

  it("renders a vector for legacy emoji names", () => {
    const { container } = render(<Icon name="🌍" />);
    expect(container.querySelector("svg")).toBeInTheDocument();
  });

  it("renders nothing inside the span for an unknown icon name", () => {
    const { container } = render(<Icon name="does-not-exist" />);
    expect(container.querySelector("svg")).toBeNull();
  });

  it("renders the previously missing client icons as vectors", () => {
    for (const name of ["⚽", "🏆", "🎥", "🥅", "🦶", "🪪", "🗓"]) {
      const { container, unmount } = render(<Icon name={name} />);
      expect(container.querySelector("svg")).toBeInTheDocument();
      unmount();
    }
  });

  it("renders compound emojis and mixed text as vectors", () => {
    const { container } = render(<IconText text="🧑‍💼 Club 🏆" size={14} />);
    expect(container.querySelectorAll("svg")).toHaveLength(2);
    expect(container).toHaveTextContent("Club");
  });

  it("applies the className to the wrapping span", () => {
    const { container } = render(
      <Icon name="chevron-down" className="text-white/30" />,
    );
    expect(container.querySelector("span")).toHaveClass("text-white/30");
  });

  it("applies the requested size to the svg", () => {
    const { container } = render(<Icon name="users" size={32} />);
    const svg = container.querySelector("svg");
    expect(svg).toHaveAttribute("width", "32");
    expect(svg).toHaveAttribute("height", "32");
  });
});
