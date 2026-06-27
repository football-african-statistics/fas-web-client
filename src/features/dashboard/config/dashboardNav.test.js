import { describe, it, expect } from "vitest";
import { navForRole, DASHBOARD_NAV } from "./dashboardNav";
import { ROLES } from "../../auth/config/roles";

describe("dashboard navigation config", () => {
  it("returns the section list for a role", () => {
    const ids = navForRole(ROLES.PLAYER).map((i) => i.id);
    expect(ids).toContain("overview");
    expect(ids).toContain("stats");
    expect(ids).toContain("media");
  });

  it("returns an empty list for an unknown role", () => {
    expect(navForRole("ghost")).toEqual([]);
  });

  it("starts every role with an ungated overview section", () => {
    for (const role of Object.keys(DASHBOARD_NAV)) {
      const nav = navForRole(role);
      expect(nav[0].id).toBe("overview");
      expect(nav[0].permission).toBeUndefined();
    }
  });

  it("gates admin-only sections behind permissions", () => {
    const users = navForRole(ROLES.PLATFORM_ADMIN).find((i) => i.id === "users");
    expect(users.permission).toBe("users:manage");
  });
});
