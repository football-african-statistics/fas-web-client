import { describe, it, expect } from "vitest";
import { render } from "../../../test/test-utils";
import DashAvatar from "./DashAvatar";

describe("DashAvatar", () => {
  it("renders its content as a vector icon", () => {
    render(<DashAvatar>⚽</DashAvatar>);
    expect(document.querySelector(".dash-avatar svg")).toBeInTheDocument();
  });

  it("applies the requested size", () => {
    render(<DashAvatar size={80}>🛡</DashAvatar>);
    const el = document.querySelector(".dash-avatar");
    expect(el).toHaveClass("dash-avatar");
    expect(el).toHaveStyle({ width: "80px", height: "80px" });
  });
});
