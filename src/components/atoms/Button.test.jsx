import { describe, it, expect, vi } from "vitest";
import { render, screen, userEvent } from "../../test/test-utils";
import Button from "./Button";

describe("Button", () => {
  it("renders its children", () => {
    render(<Button>Subscribe</Button>);
    expect(
      screen.getByRole("button", { name: "Subscribe" }),
    ).toBeInTheDocument();
  });

  it("applies the primary variant styles by default", () => {
    render(<Button>Default</Button>);
    expect(screen.getByRole("button")).toHaveClass("bg-[#00D46A]");
  });

  it("applies the requested variant styles", () => {
    render(<Button variant="outline">Log In</Button>);
    expect(screen.getByRole("button")).toHaveClass("bg-transparent");
  });

  it("merges custom className with the base styles", () => {
    render(<Button className="w-full">Wide</Button>);
    const button = screen.getByRole("button");
    expect(button).toHaveClass("w-full");
    expect(button).toHaveClass("rounded-lg");
  });

  it("calls onClick when clicked", async () => {
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Click</Button>);
    await userEvent.click(screen.getByRole("button"));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("forwards extra props such as type and disabled", () => {
    render(
      <Button type="submit" disabled>
        Send
      </Button>,
    );
    const button = screen.getByRole("button");
    expect(button).toHaveAttribute("type", "submit");
    expect(button).toBeDisabled();
  });
});
