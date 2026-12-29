import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, userEvent, waitFor } from "../../../test/test-utils";
import { mockGraphqlByOperation } from "../../../test/graphqlMock";

vi.mock("../../../lib/graphqlClient", async (orig) => ({
  ...(await orig()),
  graphqlRequest: vi.fn(),
}));
import { graphqlRequest } from "../../../lib/graphqlClient";
import UsersTable from "./UsersTable";
import { authState } from "../../auth/config/authState";
import { setTokens, clearTokens } from "../../../lib/authToken";

const API = {
  Roles: { roles: [{ id: "r1", code: "COACH", name: "Coach" }] },
  Users: (vars) => ({
    users: {
      items: [{ id: "u1", email: "coach@club.africa", roles: vars.role ? [vars.role] : ["COACH"], createdAt: "2026-09-01T00:00:00Z", updatedAt: "2026-09-01T00:00:00Z" }],
      total: 1,
      page: 1,
      limit: 25,
    },
  }),
  UserSuspend: { userSuspend: true },
  UserReactivate: { userReactivate: true },
  UserDelete: { userDelete: true },
};

describe("UsersTable", () => {
  beforeEach(() => {
    graphqlRequest.mockReset();
    mockGraphqlByOperation(graphqlRequest, API);
  });
  afterEach(() => clearTokens());

  it("asks to sign in without an API session (no demo accounts)", () => {
    render(<UsersTable />, { preloadedState: authState("platform_admin") });
    expect(screen.getByText(/Sign in with an administrator account/i)).toBeInTheDocument();
    expect(graphqlRequest.mock.calls.some((c) => c[0].includes("query Users"))).toBe(false);
  });

  it("lists real accounts, filters by role and suspends / reactivates by email", async () => {
    setTokens({ idToken: "id", accessToken: "acc" });
    vi.spyOn(window, "confirm").mockReturnValue(true);
    const edit = vi.fn();
    render(<UsersTable onEditUser={edit} />, { preloadedState: authState("platform_admin") });

    expect(await screen.findByText("coach@club.africa")).toBeInTheDocument();
    expect(screen.getByText("1 account(s)")).toBeInTheDocument();

    await screen.findByRole("option", { name: "Coach" });
    await userEvent.selectOptions(screen.getByRole("combobox", { name: "Filter by role" }), "COACH");
    await waitFor(() => {
      const call = graphqlRequest.mock.calls.filter((c) => c[0].includes("query Users")).at(-1);
      expect(call[1]).toMatchObject({ role: "COACH", page: 1 });
      expect(call[2].auth).toBe(true);
    });

    await userEvent.click(screen.getByRole("button", { name: "Edit user" }));
    expect(edit).toHaveBeenCalledWith(expect.objectContaining({ id: "u1", email: "coach@club.africa" }));

    await userEvent.click(screen.getByRole("button", { name: "Suspend" }));
    expect(await screen.findByText("Suspended coach@club.africa.")).toBeInTheDocument();
    expect(graphqlRequest.mock.calls.find((c) => c[0].includes("UserSuspend"))[1]).toEqual({ email: "coach@club.africa" });

    await userEvent.click(screen.getByRole("button", { name: "Reactivate" }));
    expect(await screen.findByText("Reactivated coach@club.africa.")).toBeInTheDocument();
  });

  it("deletes the account so the email can be registered again", async () => {
    setTokens({ idToken: "id", accessToken: "acc" });
    vi.spyOn(window, "confirm").mockReturnValue(true);
    render(<UsersTable />, { preloadedState: authState("platform_admin") });
    await screen.findByText("coach@club.africa");

    await userEvent.click(screen.getByRole("button", { name: "Delete" }));
    expect(await screen.findByText("Deleted coach@club.africa. The email can be registered again.")).toBeInTheDocument();
    const call = graphqlRequest.mock.calls.find((c) => c[0].includes("UserDelete"));
    expect(call).toBeTruthy();
    expect(call[1]).toEqual({ email: "coach@club.africa" });
    expect(call[2].auth).toBe(true);
  });
});
