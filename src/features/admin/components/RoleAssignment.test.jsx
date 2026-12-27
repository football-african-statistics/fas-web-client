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

  it("checks the email and assigns the chosen role by email", async () => {
    mockGraphqlByOperation(graphqlRequest, {
      ...ROLES,
      ...COUNTRIES,
      UserExistsByEmail: { userExistsByEmail: false },
      AssignRoleByEmail: { assignRoleByEmail: true },
    });
    render(<RoleAssignment />, { preloadedState: authState("platform_admin") });
    await screen.findByRole("option", { name: "Coach / Staff (COACH)" });

    await userEvent.type(screen.getByPlaceholderText("user@example.com"), "new.coach@fas.africa");
    await userEvent.tab();
    expect(await screen.findByText("New account — it will be created")).toBeInTheDocument();

    await userEvent.selectOptions(screen.getAllByRole("combobox")[0], "COACH");
    await userEvent.type(screen.getByRole("textbox", { name: /First name/ }), "Aliou");
    await screen.findByRole("option", { name: "Colombia (CO)" });
    await userEvent.selectOptions(screen.getByRole("combobox", { name: "Country (new accounts)" }), "CO");
    await userEvent.click(screen.getByRole("button", { name: "Assign role" }));

    expect(await screen.findByText("Assigned COACH to new.coach@fas.africa.")).toBeInTheDocument();
    const call = graphqlRequest.mock.calls.find((c) => c[0].includes("AssignRoleByEmail"));
    expect(call[1]).toEqual({ email: "new.coach@fas.africa", roleCode: "COACH", firstName: "Aliou", country: "CO" });
    expect(call[2].auth).toBe(true);
    await waitFor(() => expect(graphqlRequest.mock.calls.filter((c) => c[0].includes("AssignRoleByEmail")) ).toHaveLength(1));
  });

  it("creates a user with password, role and country scope in one step", async () => {
    mockGraphqlByOperation(graphqlRequest, {
      ...ROLES,
      ...COUNTRIES,
      UserExistsByEmail: { userExistsByEmail: false },
      AdminUserCreate: { adminUserCreate: true },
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