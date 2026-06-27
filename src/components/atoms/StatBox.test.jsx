import { describe, it, expect } from "vitest";
import { render, screen } from "../../test/test-utils";
import StatBox from "./StatBox";

describe("StatBox", () => {
  it("renders the value and label", () => {
    render(<StatBox value="38" label="Apps" />);
    expect(screen.getByText("38")).toBeInTheDocument();
    expect(screen.getByText("Apps")).toBeInTheDocument();
  });

  it("uses the base sbox class for the green (default) variant", () => {
    const { container } = render(<StatBox value="1" label="x" />);
    const box = container.querySelector(".sbox");
    expect(box).toBeInTheDocument();
    expect(box).not.toHaveClass("gold", "blue", "red", "white");
  });

  it("applies the variant modifier class", () => {
    const { container } = render(<StatBox value="11" label="Goals" variant="gold" />);
    expect(container.querySelector(".sbox")).toHaveClass("gold");
  });
});
