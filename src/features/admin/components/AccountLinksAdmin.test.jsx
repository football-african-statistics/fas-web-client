import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, userEvent, waitFor } from "../../../test/test-utils";
import { mockGraphqlByOperation, list } from "../../../test/graphqlMock";

vi.mock("../../../lib/graphqlClient", async (orig) => ({
  ...(await orig()),
  graphqlRequest: vi.fn(),
}));
import { graphqlRequest } from "../../../lib/graphqlClient";
import AccountLinksAdmin from "./AccountLinksAdmin";
import { authState } from "../../auth/config/authState";
import { setTokens, clearTokens } from "../../../lib/authToken";

const API = {
  Users: { users: { items: [{ id: "u1", email: "player@club.africa", roles: ["PLAYER"] }], total: 1, page: 1, limit: 500 } },
  Players: { players: list([
    { id: "p1", firstName: "Victor", lastName: "Osimhen", userId: null },
    { id: "p2", firstName: "Ademola", lastName: "Lookman", userId: "u1" },
  ]) },
  Teams: { teams: list([{ id: "t1", name: "Enyimba FC", userId: null }]) },
  PlayerLinkUser: (vars) => ({ playerLinkUser: { id: vars.playerId, userId: vars.userId } }),
  TeamLinkUser: (vars) => ({ teamLinkUser: { id: vars.teamId, userId: vars.userId } }),
};

describe("AccountLinksAdmin", () => {
  beforeEach(() => {
    graphqlRequest.mockReset();
    mockGraphqlByOperation(graphqlRequest, API);
    setTokens({ idToken: "id", accessToken: "acc" });
  });
  afterEach(() => clearTokens());

  it("links a player profile to an account and lists existing links", async () => {
    render(<AccountLinksAdmin />, { preloadedState: authState("platform_admin") });

    // Ya vinculado: aparece en la tabla con el email de la cuenta.
    expect(await screen.findByRole("cell", { name: "Ademola Lookman" })).toBeInTheDocument();
    expect(screen.getByRole("cell", { name: "player@club.africa" })).toBeInTheDocument();

    await userEvent.selectOptions(screen.getByRole("combobox", { name: "Profile" }), "p1");
    await screen.findByRole("option", { name: "player@club.africa (PLAYER)" });
    await userEvent.selectOptions(screen.getByRole("combobox", { name: "Account" }), "u1");
    await userEvent.click(screen.getByRole("button", { name: "Link account" }));

    await waitFor(() => {
      const call = graphqlRequest.mock.calls.find((c) => c[0].includes("PlayerLinkUser"));
      expect(call[1]).toEqual({ playerId: "p1", userId: "u1" });
      expect(call[2].auth).toBe(true);
    });
    expect(await screen.findByText("Linked Victor Osimhen to player@club.africa.")).toBeInTheDocument();
  });

  it("unlinks with userId null and switches profile type", async () => {
    render(<AccountLinksAdmin />, { preloadedState: authState("platform_admin") });
    await screen.findByRole("cell", { name: "Ademola Lookman" });
    await userEvent.click(screen.getByRole("button", { name: "Unlink" }));
    await waitFor(() => {
      const call = graphqlRequest.mock.calls.find((c) => c[0].includes("PlayerLinkUser"));
      expect(call[1]).toEqual({ playerId: "p2", userId: null });
    });

    await userEvent.selectOptions(screen.getByRole("combobox", { name: "Profile type" }), "team");
    expect(await screen.findByRole("option", { name: "Enyimba FC" })).toBeInTheDocument();
  });
});
