import { describe, it, expect } from "vitest";
import {
  ROLES,
  ROLE_PERMISSIONS,
  ROLE_META,
  roleHasPermission,
  homeForRole,
  isAdminRole,
  PERMISSIONS,
  mapBackendRole,
  INTERNAL_ROLES,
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
    const adminOnly = [PERMISSIONS.USERS_MANAGE, PERMISSIONS.ROLES_ASSIGN, PERMISSIONS.PLATFORM_CONFIGURE];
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

  it("grants OPERATOR editorial + audit access but no users/roles/platform config", () => {
    expect(roleHasPermission(ROLES.OPERATOR, PERMISSIONS.EDITORIAL_ACCESS)).toBe(true);
    expect(roleHasPermission(ROLES.OPERATOR, PERMISSIONS.AUDIT_READ)).toBe(true);
    expect(roleHasPermission(ROLES.OPERATOR, PERMISSIONS.USERS_MANAGE)).toBe(false);
    expect(roleHasPermission(ROLES.OPERATOR, PERMISSIONS.ROLES_ASSIGN)).toBe(false);
    expect(roleHasPermission(ROLES.OPERATOR, PERMISSIONS.PLATFORM_CONFIGURE)).toBe(false);
  });

  it("limits country/league editors to the editorial panel", () => {
    for (const role of [ROLES.EDITOR_COUNTRY, ROLES.EDITOR_LEAGUE]) {
      expect(roleHasPermission(role, PERMISSIONS.EDITORIAL_ACCESS)).toBe(true);
      // Los CRUD editoriales aceptan este permiso para escribir; el editor
      // nunca obtiene platform:configure.
      expect(roleHasPermission(role, PERMISSIONS.PLATFORM_CONFIGURE)).toBe(false);
      for (const denied of [
        PERMISSIONS.USERS_MANAGE,
        PERMISSIONS.ROLES_ASSIGN,
        PERMISSIONS.BILLING_MANAGE,
        PERMISSIONS.PLATFORM_CONFIGURE,
        PERMISSIONS.AUDIT_READ,
        PERMISSIONS.AUDIT_VIEW,
      ]) {
        expect(roleHasPermission(role, denied)).toBe(false);
      }
    }
  });

  it("maps new backend roles without granting wildcard to non-admins", () => {
    expect(mapBackendRole("SUPER_ADMIN")).toBe(ROLES.PLATFORM_ADMIN);
    expect(mapBackendRole("ADMIN")).toBe(ROLES.PLATFORM_ADMIN);
    expect(mapBackendRole("OPERATOR")).toBe(ROLES.OPERATOR);
    expect(mapBackendRole("EDITOR_COUNTRY")).toBe(ROLES.EDITOR_COUNTRY);
    expect(mapBackendRole("editor_league")).toBe(ROLES.EDITOR_LEAGUE);
    // Legacy EDITOR pierde el antiguo mapeo a platform_admin.
    expect(mapBackendRole("EDITOR")).toBe(ROLES.MEMBER);
    for (const role of [ROLES.OPERATOR, ROLES.EDITOR_COUNTRY, ROLES.EDITOR_LEAGUE]) {
      expect(ROLE_PERMISSIONS[role]).not.toContain("*");
      expect(INTERNAL_ROLES).toContain(role);
      expect(homeForRole(role)).toBe("/internal/control");
    }
  });

  it("defines metadata and a permission list for every role", () => {
    for (const role of Object.values(ROLES)) {
      expect(ROLE_META[role]).toBeDefined();
      expect(Array.isArray(ROLE_PERMISSIONS[role])).toBe(true);
    }
  });
});
