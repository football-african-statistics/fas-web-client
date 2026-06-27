import { describe, it, expect } from "vitest";
import { render, screen } from "../../../test/test-utils";
import DashAction from "./DashAction";
import { authState } from "../../auth/config/authState";

describe("DashAction", () => {
  it("renders an ungated button", () => {
    render(<DashAction>Save</DashAction>);
    expect(screen.getByRole("button", { name: "Save" })).toHaveClass("dash-btn", "dash-btn-g");
  });

  it("renders a gated button when the role holds the permission", () => {
    render(<DashAction permission="users:manage">Create user</DashAction>, {
      preloadedState: authState("platform_admin"),
    });
    expect(screen.getByRole("button", { name: "Create user" })).toBeInTheDocument();
  });

  it("hides a gated button when the role lacks the permission", () => {
    render(<DashAction permission="users:manage">Create user</DashAction>, {
      preloadedState: authState("player"),
    });
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("applies the variant class", () => {
    render(<DashAction variant="r">Delete</DashAction>);
    expect(screen.getByRole("button")).toHaveClass("dash-btn-r");
  });
});
