import { describe, it, expect } from "vitest";
import { render, screen } from "../../../test/test-utils";
import DashAvatar from "./DashAvatar";

describe("DashAvatar", () => {
  it("renders its content", () => {
    render(<DashAvatar>⚽</DashAvatar>);
    expect(screen.getByText("⚽")).toBeInTheDocument();
  });

  it("applies the requested size", () => {
    render(<DashAvatar size={80}>🛡</DashAvatar>);
    const el = screen.getByText("🛡");
    expect(el).toHaveClass("dash-avatar");
    expect(el).toHaveStyle({ width: "80px", height: "80px" });
  });
});
