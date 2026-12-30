import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, userEvent, waitFor } from "../../../test/test-utils";
import { mockGraphqlByOperation } from "../../../test/graphqlMock";
import EditorAccessAdmin from "./EditorAccessAdmin";
import { authState } from "../../auth/config/authState";

vi.mock("../../../lib/graphqlClient", async (orig) => ({
  ...(await orig()),
  graphqlRequest: vi.fn(),
}));
import { graphqlRequest } from "../../../lib/graphqlClient";

const ADMIN = {
  id: "u1",
  email: "editor@fas.africa",
  roles: ["EDITOR_COUNTRY"],
  createdAt: "2026-01-01T00:00:00Z",
  updatedAt: "2026-01-01T00:00:00Z",
};

const COUNTRY_SCOPE = {
  id: "s1",
  scopeType: "COUNTRY",
  countryCode: "MA",
  competitionId: null,
  assignedBy: "admin-sub",
  assignedAt: "2026-01-02T00:00:00Z",
};

const COUNTRIES = {
  Countries: {
    countries: {
      items: [
        { id: "c1", name: "Morocco", isoCode: "MA" },
        { id: "c2", name: "Senegal", isoCode: "SN" },
      ],
      meta: { total: 2, page: 1, limit: 300, totalPages: 1 },
    },
  },
};

const COMPETITIONS = {
  Competitions: {
    competitions: {
      items: [
        { id: "123e4567-e89b-42d3-a456-426614174000", name: "Ligue 1 Test", code: "L1" },
        { id: "123e4567-e89b-42d3-a456-426614174001", name: "Ligue 2 Test", code: "L2" },
      ],
      meta: { total: 2, page: 1, limit: 200, totalPages: 1 },
    },
  },
};

const handlers = {
  ...COUNTRIES,
  ...COMPETITIONS,
  Users: { users: { items: [ADMIN], total: 1, page: 1, limit: 100 } },
  EditorScopeAssign: (vars) => ({
    editorScopeAssign: {
      id: "s2",
      assignedBy: "admin-sub",
      assignedAt: "2026-01-03T00:00:00Z",
      countryCode: null,
      competitionId: null,
      ...vars.input,
    },
  }),
  EditorScopeRevoke: { editorScopeRevoke: true },
  AssignRoleByEmail: { assignRoleByEmail: true },
  RemoveRoleByEmail: { removeRoleByEmail: true },
};

const countryAccess = () => ({
  userEditorAccess: {
    userId: "u1",
    roles: ["EDITOR_COUNTRY"],
    scopes: [COUNTRY_SCOPE],
  },
});

describe("EditorAccessAdmin", () => {
  beforeEach(() => {
    graphqlRequest.mockReset();
    mockGraphqlByOperation(graphqlRequest, {
      ...handlers,
      UserEditorAccess: countryAccess(),
    });
  });

  it("lists a user's roles and assigned scopes", async () => {
    render(<EditorAccessAdmin />, { preloadedState: authState("platform_admin") });
    expect(await screen.findByRole("option", { name: /editor@fas.africa/ })).toBeInTheDocument();
    await userEvent.selectOptions(screen.getByRole("combobox"), "u1");
    expect(await screen.findAllByText("editor@fas.africa")).not.toHaveLength(0);
    expect(await screen.findByText("MA")).toBeInTheDocument();
    expect(screen.getAllByText("COUNTRY").length).toBeGreaterThan(0);
  });

  it("assigns a COUNTRY scope with an uppercase ISO code", async () => {
    render(<EditorAccessAdmin />, { preloadedState: authState("platform_admin") });
    await screen.findByRole("option", { name: /editor@fas.africa/ });
    await userEvent.selectOptions(screen.getByRole("combobox"), "u1");
    await screen.findByText("MA");
    await userEvent.selectOptions(screen.getByRole("combobox", { name: "Country (ISO alpha-2)" }), "SN");
    await userEvent.click(screen.getByRole("button", { name: "Assign scope" }));

    await waitFor(() => {
      const call = graphqlRequest.mock.calls.find((c) => c[0].includes("EditorScopeAssign"));
      expect(call).toBeTruthy();
      expect(call[1].input).toEqual({ userId: "u1", scopeType: "COUNTRY", countryCode: "SN" });
      expect(call[2].auth).toBe(true);
    });
  });

  it("revokes a scope", async () => {
    render(<EditorAccessAdmin />, { preloadedState: authState("platform_admin") });
    await screen.findByRole("option", { name: /editor@fas.africa/ });
    await userEvent.selectOptions(screen.getByRole("combobox"), "u1");
    await userEvent.click(await screen.findByRole("button", { name: "Revoke" }));

    await waitFor(() => {
      const call = graphqlRequest.mock.calls.find((c) => c[0].includes("EditorScopeRevoke"));
      expect(call).toBeTruthy();
      expect(call[1].input).toEqual({ userId: "u1", scopeId: "s1" });
    });
  });

  it("hides mutation controls from operators (read-only)", async () => {
    render(<EditorAccessAdmin />, { preloadedState: authState("operator") });
    await screen.findByRole("option", { name: /editor@fas.africa/ });
    await userEvent.selectOptions(screen.getByRole("combobox"), "u1");
    await screen.findByText("MA");
    expect(screen.queryByRole("button", { name: "Assign scope" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Revoke" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Assign role" })).not.toBeInTheDocument();
  });

  it("assigns the editorial role before the scope", async () => {
    render(<EditorAccessAdmin />, { preloadedState: authState("platform_admin") });
    await screen.findByRole("option", { name: /editor@fas.africa/ });
    await userEvent.selectOptions(screen.getByRole("combobox"), "u1");
    await screen.findByText("MA");

    await userEvent.click(screen.getByRole("button", { name: "Assign role" }));
    await waitFor(() => {
      const call = graphqlRequest.mock.calls.find((c) => c[0].includes("AssignRoleByEmail"));
      expect(call).toBeTruthy();
      expect(call[1]).toEqual({ email: "editor@fas.africa", roleCode: "EDITOR_COUNTRY" });
    });
  });

  it("only offers the scope type that matches the user's editor role", async () => {
    mockGraphqlByOperation(graphqlRequest, {
      ...handlers,
      UserEditorAccess: {
        userEditorAccess: {
          userId: "u1",
          roles: ["EDITOR_LEAGUE"],
          scopes: [],
        },
      },
    });
    render(<EditorAccessAdmin />, { preloadedState: authState("platform_admin") });
    await screen.findByRole("option", { name: /editor@fas.africa/ });
    await userEvent.selectOptions(screen.getByRole("combobox"), "u1");

    // The backend rejects a league scope for an EDITOR_COUNTRY user; the form
    // must follow the authoritative roles instead of offering an invalid type.
    expect(await screen.findByRole("option", { name: "LEAGUE" })).toBeInTheDocument();
    expect(screen.queryByRole("option", { name: "COUNTRY" })).not.toBeInTheDocument();

    const competitionId = "123e4567-e89b-42d3-a456-426614174000";
    await userEvent.selectOptions(
      screen.getByRole("combobox", { name: "Competition" }),
      competitionId,
    );
    await userEvent.click(screen.getByRole("button", { name: "Assign scope" }));

    await waitFor(() => {
      const call = graphqlRequest.mock.calls.find((c) => c[0].includes("EditorScopeAssign"));
      expect(call).toBeTruthy();
      expect(call[1].input).toEqual({
        userId: "u1",
        scopeType: "LEAGUE",
        competitionId,
      });
    });
  });
});