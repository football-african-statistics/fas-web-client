import { describe, it, expect } from "vitest";
import {
  ROLES,
  ROLE_PERMISSIONS,
  ROLE_META,
  roleHasPermission,
  homeForRole,
  isAdminRole,
  PERMISSIONS,
} from "./roles";

describe("roles RBAC", () => {
  it("grants the platform admin every permission via the wildcard", () => {
    expect(roleHasPermission(ROLES.PLATFORM_ADMIN, PERMISSIONS.USERS_MANAGE)).toBe(true);
    expect(roleHasPermission(ROLES.PLATFORM_ADMIN, "anything:at-all")).toBe(true);
  });

  it("grants role-specific permissions", () => {
    expect(roleHasPermission(ROLES.COACH, PERMISSIONS.SQUAD_MANAGE)).toBe(true);
    expect(roleHasPermission(ROLES.AGENT, PERMISSIONS.CLIENTS_MANAGE)).toBe(true);
  });

  it("denies permissions a role does not have", () => {
    expect(roleHasPermission(ROLES.PLAYER, PERMISSIONS.USERS_MANAGE)).toBe(false);
    expect(roleHasPermission(ROLES.PLAYER, PERMISSIONS.TRANSFERS_MANAGE)).toBe(false);
    expect(roleHasPermission(ROLES.REFEREE, PERMISSIONS.SQUAD_MANAGE)).toBe(false);
  });

  it("never grants admin-only permissions to non-admin roles", () => {
    const adminOnly = [PERMISSIONS.USERS_MANAGE, PERMISSIONS.ROLES_ASSIGN, PERMISSIONS.PLATFORM_CONFIGURE, PERMISSIONS.AUDIT_VIEW];
    const nonAdmins = Object.values(ROLES).filter((r) => r !== ROLES.PLATFORM_ADMIN);
    for (const role of nonAdmins) {
      for (const perm of adminOnly) {
        expect(roleHasPermission(role, perm)).toBe(false);
      }
    }
  });

  it("returns false for unknown roles", () => {
    expect(roleHasPermission("ghost", PERMISSIONS.PROFILE_VIEW)).toBe(false);
  });

  it("maps each role to its dashboard home", () => {
    expect(homeForRole(ROLES.PLAYER)).toBe("/dashboard/player");
    expect(homeForRole(ROLES.PLATFORM_ADMIN)).toBe("/internal/control");
    expect(homeForRole("ghost")).toBe("/dashboard");
  });

  it("identifies the admin role", () => {
    expect(isAdminRole(ROLES.PLATFORM_ADMIN)).toBe(true);
    expect(isAdminRole(ROLES.COACH)).toBe(false);
  });

  it("defines metadata and a permission list for every role", () => {
    for (const role of Object.values(ROLES)) {
      expect(ROLE_META[role]).toBeDefined();
      expect(Array.isArray(ROLE_PERMISSIONS[role])).toBe(true);
    }
  });
});
