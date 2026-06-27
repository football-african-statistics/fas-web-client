import { describe, it, expect } from "vitest";
import { render, screen } from "../../../test/test-utils";
import { usePermissions } from "./usePermissions";
import { authState } from "../config/authState";

const Probe = ({ check, mode }) => {
  const { can } = usePermissions();
  return <span data-testid="r">{String(can(check, mode ? { mode } : undefined))}</span>;
};

const result = (ui, preloadedState) => {
  const { unmount } = render(ui, { preloadedState });
  const text = screen.getByTestId("r").textContent;
  unmount();
  return text;
};

describe("usePermissions", () => {
  it("grants a permission the role holds", () => {
    expect(result(<Probe check="squad:manage" />, authState("coach"))).toBe("true");
  });

  it("denies a permission the role lacks", () => {
    expect(result(<Probe check="users:manage" />, authState("coach"))).toBe("false");
  });

  it("grants everything to the admin", () => {
    expect(result(<Probe check="users:manage" />, authState("platform_admin"))).toBe("true");
  });

  it("supports any-of (default) and all-of modes", () => {
    expect(result(<Probe check={["users:manage", "squad:manage"]} />, authState("coach"))).toBe("true");
    expect(result(<Probe check={["users:manage", "squad:manage"]} mode="all" />, authState("coach"))).toBe("false");
  });

  it("denies when signed out", () => {
    expect(result(<Probe check="profile:view" />, authState(null))).toBe("false");
  });
});
