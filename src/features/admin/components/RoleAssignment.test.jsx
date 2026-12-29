import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, userEvent } from "../../../test/test-utils";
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
  { id: "4", code: "CLUB_ADMIN", name: "Club Administrator", isActive: true },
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

const COMPETITIONS = {
  Competitions: {
    competitions: {
      items: [{ id: "123e4567-e89b-42d3-a456-426614174000", name: "Botola", code: "BOT" }],
      meta: { total: 1, page: 1, limit: 200, totalPages: 1 },
    },
  },
};

const ENTITIES = {
  Teams: { teams: { items: [{ id: "team-1", name: "APR FC" }], meta: { total: 1, page: 1, limit: 500, totalPages: 1 } } },
  Players: { players: { items: [{ id: "player-1", firstName: "Aliou", lastName: "Cissé" }], meta: { total: 1, page: 1, limit: 1000, totalPages: 1 } } },
  Coaches: { coaches: { items: [{ id: "coach-1", firstName: "Luis", lastName: "Milla" }], meta: { total: 1, page: 1, limit: 500, totalPages: 1 } } },
  Referees: { referees: { items: [{ id: "ref-1", firstName: "Janny", lastName: "Sikazwe" }], meta: { total: 1, page: 1, limit: 500, totalPages: 1 } } },
  UserEditorAccess: { userEditorAccess: { userId: "u1", email: "editor@fas.africa", roles: ["EDITOR_COUNTRY"], scopes: [] } },
};

const renderForm = ({ user } = {}) =>
  render(<RoleAssignment user={user} />, { preloadedState: authState("platform_admin") });

describe("RoleAssignment", () => {
  beforeEach(() => {
    graphqlRequest.mockReset();
    mockGraphqlByOperation(graphqlRequest, {
      ...ROLES,
      ...COUNTRIES,
      ...COMPETITIONS,
      ...ENTITIES,
      UserExistsByEmail: { userExistsByEmail: false },
      AdminUserCreate: { adminUserCreate: { id: "new-id", email: "club@fas.africa", roles: ["CLUB_ADMIN"] } },
      AdminUserUpdate: { adminUserUpdate: true },
      TeamLinkUser: { teamLinkUser: { id: "team-1", userId: "new-id" } },
    });
  });

  it("creates a club admin and links its club profile", async () => {
    renderForm();
    await screen.findByRole("option", { name: "Coach / Staff (COACH)" });

    await userEvent.type(screen.getByPlaceholderText("user@example.com"), "new.coach@fas.africa");
    await userEvent.type(screen.getByLabelText("Password"), "Secret123!");
    await userEvent.selectOptions(screen.getAllByRole("combobox")[0], "CLUB_ADMIN");
    await userEvent.selectOptions(await screen.findByLabelText("Club / national team"), "team-1");
    await userEvent.click(screen.getByRole("button", { name: /Create user/i }));

    expect(await screen.findByText("User created with password and access assigned.")).toBeInTheDocument();
    const call = graphqlRequest.mock.calls.find((c) => c[0].includes("AdminUserCreate"));
    expect(call[1].input).toMatchObject({
      email: "new.coach@fas.africa",
      password: "Secret123!",
      roleCode: "CLUB_ADMIN",
    });
    expect(call[2].auth).toBe(true);
    const link = graphqlRequest.mock.calls.find((c) => c[0].includes("TeamLinkUser"));
    expect(link[1]).toEqual({ teamId: "team-1", userId: "new-id" });
  });

  it("shows a country select for EDITOR_COUNTRY", async () => {
    renderForm();
    await screen.findByRole("option", { name: "Country Editor (EDITOR_COUNTRY)" });
    await userEvent.selectOptions(screen.getAllByRole("combobox")[0], "EDITOR_COUNTRY");
    expect(await screen.findByLabelText("Country (ISO alpha-2)")).toBeInTheDocument();
  });

  it("links a club profile when creating a CLUB_ADMIN", async () => {
    mockGraphqlByOperation(graphqlRequest, {
      ...ROLES,
      ...COUNTRIES,
      ...COMPETITIONS,
      ...ENTITIES,
      UserExistsByEmail: { userExistsByEmail: false },
      AdminUserCreate: { adminUserCreate: { id: "new-id", email: "club@fas.africa", roles: ["CLUB_ADMIN"] } },
      TeamLinkUser: { teamLinkUser: { id: "team-1", userId: "new-id" } },
    });
    renderForm();
    await screen.findByRole("option", { name: "Club Administrator (CLUB_ADMIN)" });

    await userEvent.type(screen.getByPlaceholderText("user@example.com"), "club@fas.africa");
    await userEvent.type(screen.getByLabelText("Password"), "Secret123!");
    await userEvent.selectOptions(screen.getAllByRole("combobox")[0], "CLUB_ADMIN");
    await userEvent.selectOptions(await screen.findByLabelText("Club / national team"), "team-1");
    await userEvent.click(screen.getByRole("button", { name: /Create user/i }));

    await vi.waitFor(() => {
      const call = graphqlRequest.mock.calls.find((c) => c[0].includes("TeamLinkUser"));
      expect(call).toBeTruthy();
      expect(call[1]).toEqual({ teamId: "team-1", userId: "new-id" });
    });
  });

  it("links the selected role profile automatically when editing an existing club admin", async () => {
    mockGraphqlByOperation(graphqlRequest, {
      ...ROLES,
      ...COUNTRIES,
      ...COMPETITIONS,
      ...ENTITIES,
      Teams: { teams: { items: [{ id: "team-1", name: "APR FC", userId: "u1" }], meta: { total: 1, page: 1, limit: 500, totalPages: 1 } } },
      UserEditorAccess: { userEditorAccess: { userId: "u1", email: "club@fas.africa", roles: ["CLUB_ADMIN"], scopes: [] } },
      AdminUserUpdate: { adminUserUpdate: true },
      TeamLinkUser: { teamLinkUser: { id: "team-1", userId: "u1" } },
    });
    render(<RoleAssignment user={{ id: "u1", email: "club@fas.africa" }} />, { preloadedState: authState("platform_admin") });

    expect(await screen.findByDisplayValue("club@fas.africa")).toBeInTheDocument();
    expect(await screen.findByLabelText("Club / national team")).toHaveValue("team-1");
    expect(screen.queryByRole("button", { name: /Link profile/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^Unlink$/i })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Save changes" }));

    expect(await screen.findByText("User updated.")).toBeInTheDocument();
    const call = graphqlRequest.mock.calls.find((c) => c[0].includes("TeamLinkUser"));
    expect(call[1]).toEqual({ teamId: "team-1", userId: "u1" });
  });

  it("loads the same form for an existing user and saves changes", async () => {
    mockGraphqlByOperation(graphqlRequest, {
      ...ROLES,
      ...COUNTRIES,
      ...COMPETITIONS,
      ...ENTITIES,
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