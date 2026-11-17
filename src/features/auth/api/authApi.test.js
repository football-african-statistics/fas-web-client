import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("../../../lib/graphqlClient", async (orig) => ({
  ...(await orig()),
  graphqlRequest: vi.fn(),
}));
import { graphqlRequest } from "../../../lib/graphqlClient";
import {
  fetchPermissions,
  fetchRoles,
  fetchPermissionCatalog,
  userExistsByEmail,
  assignRoleByEmail,
  removeRoleByEmail,
  fetchUsers,
  suspendUser,
  reactivateUser,
  updateMyProfile,
  changePassword,
  disableMfa,
} from "./authApi";

describe("authApi — roles & accounts", () => {
  beforeEach(() => graphqlRequest.mockReset());

  it("fetchPermissions queries rolePermissions by roleCode (permissions takes no args)", async () => {
    graphqlRequest.mockResolvedValueOnce({ rolePermissions: ["teams:read"] });
    await expect(fetchPermissions("COACH")).resolves.toEqual(["teams:read"]);
    const [query, vars] = graphqlRequest.mock.calls[0];
    expect(query).toContain("rolePermissions(roleCode: $roleCode)");
    expect(vars).toEqual({ roleCode: "COACH" });
  });

  it("fetchRoles and fetchPermissionCatalog return the lists", async () => {
    graphqlRequest.mockResolvedValueOnce({ roles: [{ code: "SUPER_ADMIN" }] });
    await expect(fetchRoles()).resolves.toEqual([{ code: "SUPER_ADMIN" }]);
    graphqlRequest.mockResolvedValueOnce({ permissions: [{ code: "teams:read", module: "teams" }] });
    await expect(fetchPermissionCatalog()).resolves.toHaveLength(1);
  });

  it("userExistsByEmail is public", async () => {
    graphqlRequest.mockResolvedValueOnce({ userExistsByEmail: true });
    await expect(userExistsByEmail("a@b.com")).resolves.toBe(true);
    const [, vars, opts] = graphqlRequest.mock.calls[0];
    expect(vars).toEqual({ email: "a@b.com" });
    expect(opts?.auth).toBeFalsy();
  });

  it("assign/remove role by email send flat args and require auth", async () => {
    graphqlRequest.mockResolvedValueOnce({ assignRoleByEmail: true });
    await assignRoleByEmail({ email: "a@b.com", roleCode: "COACH", firstName: "Ana" });
    expect(graphqlRequest.mock.calls[0][1]).toEqual({ email: "a@b.com", roleCode: "COACH", firstName: "Ana" });
    expect(graphqlRequest.mock.calls[0][2].auth).toBe(true);

    graphqlRequest.mockResolvedValueOnce({ removeRoleByEmail: true });
    await expect(removeRoleByEmail({ email: "a@b.com", roleCode: "COACH" })).resolves.toBe(true);
    expect(graphqlRequest.mock.calls[1][1]).toEqual({ email: "a@b.com", roleCode: "COACH" });
  });
});

describe("authApi — cuentas y cuenta propia", () => {
  beforeEach(() => graphqlRequest.mockReset());

  it("fetchUsers forwards filters with auth", async () => {
    graphqlRequest.mockResolvedValueOnce({ users: "ok" });
    await expect(fetchUsers({ page: 2, limit: 10, role: "COACH" })).resolves.toBe("ok");
    const [query, vars, opts] = graphqlRequest.mock.calls[0];
    expect(query).toContain("users");
    expect(vars).toEqual({ page: 2, limit: 10, role: "COACH", email: undefined });
    expect(Boolean(opts?.auth)).toBe(true);
  });

  it("suspendUser sends the email", async () => {
    graphqlRequest.mockResolvedValueOnce({ userSuspend: "ok" });
    await expect(suspendUser("a@b.c")).resolves.toBe("ok");
    const [query, vars, opts] = graphqlRequest.mock.calls[0];
    expect(query).toContain("userSuspend");
    expect(vars).toEqual({ email: "a@b.c" });
    expect(Boolean(opts?.auth)).toBe(true);
  });

  it("reactivateUser sends the email", async () => {
    graphqlRequest.mockResolvedValueOnce({ userReactivate: "ok" });
    await expect(reactivateUser("a@b.c")).resolves.toBe("ok");
    const [query, vars, opts] = graphqlRequest.mock.calls[0];
    expect(query).toContain("userReactivate");
    expect(vars).toEqual({ email: "a@b.c" });
    expect(Boolean(opts?.auth)).toBe(true);
  });

  it("updateMyProfile wraps input", async () => {
    graphqlRequest.mockResolvedValueOnce({ myProfileUpdate: "ok" });
    await expect(updateMyProfile({ accessToken: "t", firstName: "A" })).resolves.toBe("ok");
    const [query, vars, opts] = graphqlRequest.mock.calls[0];
    expect(query).toContain("myProfileUpdate");
    expect(vars).toEqual({ input: { accessToken: "t", firstName: "A" } });
    expect(Boolean(opts?.auth)).toBe(true);
  });

  it("changePassword wraps input", async () => {
    graphqlRequest.mockResolvedValueOnce({ passwordChange: "ok" });
    await expect(changePassword({ accessToken: "t", previousPassword: "a", newPassword: "b" })).resolves.toBe("ok");
    const [query, vars, opts] = graphqlRequest.mock.calls[0];
    expect(query).toContain("passwordChange");
    expect(vars).toEqual({ input: { accessToken: "t", previousPassword: "a", newPassword: "b" } });
    expect(Boolean(opts?.auth)).toBe(true);
  });

  it("disableMfa wraps input", async () => {
    graphqlRequest.mockResolvedValueOnce({ mfaDisable: "ok" });
    await expect(disableMfa({ accessToken: "t" })).resolves.toBe("ok");
    const [query, vars, opts] = graphqlRequest.mock.calls[0];
    expect(query).toContain("mfaDisable");
    expect(vars).toEqual({ input: { accessToken: "t" } });
    expect(Boolean(opts?.auth)).toBe(true);
  });
});

describe("authApi — refresh token", () => {
  beforeEach(() => graphqlRequest.mockReset());

  it("refreshSession calls REFRESH_TOKEN mutation with input and without auth header", async () => {
    graphqlRequest.mockResolvedValueOnce({
      refreshToken: {
        accessToken: "new-access",
        idToken: "new-id",
        refreshToken: "same-or-new-refresh",
      },
    });

    const res = await (await import("./authApi")).refreshSession({
      refreshToken: "test-refresh-token",
      email: "test@example.com",
    });

    expect(res).toEqual({
      accessToken: "new-access",
      idToken: "new-id",
      refreshToken: "same-or-new-refresh",
    });

    const [query, vars, opts] = graphqlRequest.mock.calls[0];
    expect(query).toContain("refreshToken(input: $input)");
    expect(vars).toEqual({
      input: {
        refreshToken: "test-refresh-token",
        email: "test@example.com",
      },
    });
    expect(opts?.auth).toBe(false);
    expect(opts?.skipRefresh).toBe(true);
  });
});
