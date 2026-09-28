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
