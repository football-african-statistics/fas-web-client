import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, userEvent, waitFor } from "../../../test/test-utils";
import { mockGraphqlByOperation } from "../../../test/graphqlMock";

vi.mock("../../../lib/graphqlClient", async (orig) => ({
  ...(await orig()),
  graphqlRequest: vi.fn(),
}));
import { graphqlRequest } from "../../../lib/graphqlClient";
import RoleAssignment from "./RoleAssignment";
import RolesCatalog from "./RolesCatalog";
import { authState } from "../../auth/config/authState";

const ROLES = { Roles: { roles: [
  { id: "1", code: "COACH", name: "Coach / Staff", isActive: true },
  { id: "2", code: "REFEREE", name: "Referee / Match Commissioner", isActive: true },
  { id: "3", code: "EDITOR_COUNTRY", name: "Country Editor", isActive: true },
] } };

const COUNTRIES = {
  Countries: {
    countries: {
      items: [
        { id: "c1", name: "Colombia", isoCode: "CO" },
        { id: "c2", name: "Morocco", isoCode: "MA" },
      ],
      meta: { total: 2, page: 1, limit: 300, totalPages: 1 },
    },
  },
};

describe("RoleAssignment", () => {
  beforeEach(() => graphqlRequest.mockReset());

  it("creates a user with a regular role", async () => {
    mockGraphqlByOperation(graphqlRequest, {
      ...ROLES,
      ...COUNTRIES,
      UserExistsByEmail: { userExistsByEmail: false },
      AdminUserCreate: { adminUserCreate: true },
    });
    render(<RoleAssignment />, { preloadedState: authState("platform_admin") });
    await screen.findByRole("option", { name: "Coach / Staff (COACH)" });

    await userEvent.type(screen.getByPlaceholderText("user@example.com"), "new.coach@fas.africa");
    await userEvent.type(screen.getByLabelText("Password"), "Secret123!");
    await userEvent.selectOptions(screen.getAllByRole("combobox")[0], "COACH");
    await userEvent.click(screen.getByRole("button", { name: /Create user/i }));

    expect(await screen.findByText("User created with password and access assigned.")).toBeInTheDocument();
    const call = graphqlRequest.mock.calls.find((c) => c[0].includes("AdminUserCreate"));
    expect(call[1].input).toMatchObject({
      email: "new.coach@fas.africa",
      password: "Secret123!",
      roleCode: "COACH",
    });
    expect(call[2].auth).toBe(true);
  });

  it("creates a user with password, role and country scope in one step", async () => {
    mockGraphqlByOperation(graphqlRequest, {
      ...ROLES,
      ...COUNTRIES,
      UserExistsByEmail: { userExistsByEmail: false },
      UserEditorAccess: { userEditorAccess: { userId: "u1", email: "editor.rw@fas.africa", roles: ["EDITOR_COUNTRY"], scopes: [{ id: "s1", scopeType: "COUNTRY", countryCode: "RW", competitionId: null, assignedBy: "a", assignedAt: "2026-01-01" }] } },
      AdminUserCreate: { adminUserCreate: true },
      AdminUserUpdate: { adminUserUpdate: true },
    });
    render(<RoleAssignment />, { preloadedState: authState("platform_admin") });
    await screen.findByRole("option", { name: "Country Editor (EDITOR_COUNTRY)" });

    await userEvent.type(screen.getByPlaceholderText("user@example.com"), "editor.rw@fas.africa");
    await userEvent.type(screen.getByLabelText("Password"), "Secret123!");
    await userEvent.selectOptions(screen.getAllByRole("combobox")[0], "EDITOR_COUNTRY");
    await userEvent.selectOptions(screen.getByRole("combobox", { name: "Country (ISO alpha-2)" }), "CO");
    await userEvent.click(screen.getByRole("button", { name: /create user/i }));

    expect(await screen.findByText("User created with password and access assigned.")).toBeInTheDocument();
    const call = graphqlRequest.mock.calls.find((c) => c[0].includes("AdminUserCreate"));
    expect(call[1].input).toEqual({
      email: "editor.rw@fas.africa",
      password: "Secret123!",
      roleCode: "EDITOR_COUNTRY",
      scopeType: "COUNTRY",
      countryCode: "CO",
    });
    expect(call[2].auth).toBe(true);
  });

  it("loads the same form for an existing user and saves changes", async () => {
    mockGraphqlByOperation(graphqlRequest, {
      ...ROLES,
      ...COUNTRIES,
      UserEditorAccess: { userEditorAccess: { userId: "u1", email: "editor.rw@fas.africa", roles: ["EDITOR_COUNTRY"], scopes: [{ id: "s1", scopeType: "COUNTRY", countryCode: "RW", competitionId: null, assignedBy: "a", assignedAt: "2026-01-01" }] } },
      AdminUserUpdate: { adminUserUpdate: true },
    });
    render(<RoleAssignment user={{ id: "u1", email: "editor.rw@fas.africa" }} />, { preloadedState: authState("platform_admin") });

    expect(await screen.findByDisplayValue("editor.rw@fas.africa")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Save changes" }));

    expect(await screen.findByText("User updated.")).toBeInTheDocument();
    const call = graphqlRequest.mock.calls.find((c) => c[0].includes("AdminUserUpdate"));
    expect(call[1].input).toMatchObject({ userId: "u1", roleCode: "EDITOR_COUNTRY", scopeType: "COUNTRY", countryCode: "RW" });
    expect(call[2].auth).toBe(true);
  });
});

describe("RolesCatalog", () => {
  beforeEach(() => graphqlRequest.mockReset());

  it("lists API roles and expands their permission codes", async () => {
    mockGraphqlByOperation(graphqlRequest, {
      ...ROLES,
      RolePermissions: (vars) => ({ rolePermissions: vars.roleCode === "COACH" ? ["teams:read", "players:read"] : [] }),
    });
    render(<RolesCatalog />);
    expect(await screen.findByText("Coach / Staff (COACH)")).toBeInTheDocument();
    await userEvent.click(screen.getAllByRole("button", { name: "Permissions" })[0]);
    expect(await screen.findByText("teams:read")).toBeInTheDocument();
    expect(screen.getByText("players:read")).toBeInTheDocument();
  });
});