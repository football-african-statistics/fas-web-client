import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("../../../lib/graphqlClient", async (orig) => ({
  ...(await orig()),
  graphqlRequest: vi.fn(),
}));
import { graphqlRequest } from "../../../lib/graphqlClient";
import {
  fetchTeams,
  fetchAllTeams,
  createTeam,
  updateTeam,
  deleteTeam,
  fetchFeaturedTeams,
  createFeaturedTeam,
  updateFeaturedTeam,
  fetchMyTeams,
  linkTeamUser,
} from "./teamsApi";

describe("teamsApi", () => {
  beforeEach(() => graphqlRequest.mockReset());

  it("fetchTeams forwards pagination and does not require auth", async () => {
    graphqlRequest.mockResolvedValueOnce({ teams: { items: [{ id: "t1" }], meta: { total: 1 } } });
    const res = await fetchTeams({ page: 2, limit: 10 });
    expect(res).toEqual({ items: [{ id: "t1" }], meta: { total: 1 } });
    const [, vars, opts] = graphqlRequest.mock.calls[0];
    expect(vars).toEqual({ page: 2, limit: 10 });
    expect(opts?.auth).toBeFalsy();
  });

  it("fetchTeams forwards the name search filter", async () => {
    graphqlRequest.mockResolvedValueOnce({ teams: { items: [], meta: { total: 0 } } });
    await fetchTeams({ page: 1, limit: 50, name: "wydad" });
    const [query, vars] = graphqlRequest.mock.calls[0];
    expect(query).toContain("name: $name");
    expect(vars).toEqual({ page: 1, limit: 50, name: "wydad" });
  });

  it("fetchAllTeams concatena todas las páginas para resolver equipos fuera de la primera", async () => {
    graphqlRequest
      .mockResolvedValueOnce({
        teams: {
          items: [{ id: "t1" }],
          meta: { total: 3, totalPages: 3, limit: 200 },
        },
      })
      .mockResolvedValueOnce({
        teams: { items: [{ id: "t2" }], meta: { total: 3, totalPages: 3, limit: 200 } },
      })
      .mockResolvedValueOnce({
        teams: { items: [{ id: "t3" }], meta: { total: 3, totalPages: 3, limit: 200 } },
      });

    const res = await fetchAllTeams();

    expect(res.items.map((team) => team.id)).toEqual(["t1", "t2", "t3"]);
    expect(graphqlRequest.mock.calls.map((call) => call[1])).toEqual([
      { page: 1, limit: 200 },
      { page: 2, limit: 200 },
      { page: 3, limit: 200 },
    ]);
  });

  it("createTeam sends the input and requires auth", async () => {
    graphqlRequest.mockResolvedValueOnce({ teamCreate: { id: "t1" } });
    await createTeam({ name: "Wydad AC", federationId: "f1" });
    const [, vars, opts] = graphqlRequest.mock.calls[0];
    expect(vars.input).toEqual({ name: "Wydad AC", federationId: "f1" });
    expect(opts.auth).toBe(true);
  });

  it("updateTeam sends only input, with the id inside (UpdateTeamInput requires it)", async () => {
    graphqlRequest.mockResolvedValueOnce({ teamUpdate: { id: "t1" } });
    await updateTeam("t1", { name: "New name" });
    const [, vars] = graphqlRequest.mock.calls[0];
    expect(vars).toEqual({ input: { id: "t1", name: "New name" } });
  });

  it("deleteTeam resolves the boolean result", async () => {
    graphqlRequest.mockResolvedValueOnce({ teamDelete: true });
    await expect(deleteTeam("t1")).resolves.toBe(true);
  });

  it("fetchFeaturedTeams does not require auth", async () => {
    graphqlRequest.mockResolvedValueOnce({ featuredTeams: { items: [], meta: { total: 0 } } });
    await fetchFeaturedTeams({ page: 1, limit: 20 });
    const [, , opts] = graphqlRequest.mock.calls[0];
    expect(opts?.auth).toBeFalsy();
  });

  it("createFeaturedTeam sends the input and requires auth", async () => {
    graphqlRequest.mockResolvedValueOnce({ featuredTeamCreate: { id: "ft1" } });
    await createFeaturedTeam({ teamId: "t1", confederationId: "cf1" });
    const [, vars, opts] = graphqlRequest.mock.calls[0];
    expect(vars.input).toEqual({ teamId: "t1", confederationId: "cf1" });
    expect(opts.auth).toBe(true);
  });

  it("updateFeaturedTeam sends only input, with the id inside", async () => {
    graphqlRequest.mockResolvedValueOnce({ featuredTeamUpdate: { id: "ft1" } });
    await updateFeaturedTeam("ft1", { isActive: false });
    const [, vars] = graphqlRequest.mock.calls[0];
    expect(vars).toEqual({ input: { id: "ft1", isActive: false } });
  });
});

describe("teamsApi — vínculo cuenta", () => {
  beforeEach(() => graphqlRequest.mockReset());

  it("fetchMyTeams requires auth", async () => {
    graphqlRequest.mockResolvedValueOnce({ myTeams: "ok" });
    await expect(fetchMyTeams()).resolves.toBe("ok");
    const [query, vars, opts] = graphqlRequest.mock.calls[0];
    expect(query).toContain("myTeams");
    expect(vars).toEqual({});
    expect(Boolean(opts?.auth)).toBe(true);
  });

  it("linkTeamUser sends teamId + userId", async () => {
    graphqlRequest.mockResolvedValueOnce({ teamLinkUser: "ok" });
    await expect(linkTeamUser("t1", "u1")).resolves.toBe("ok");
    const [query, vars, opts] = graphqlRequest.mock.calls[0];
    expect(query).toContain("teamLinkUser");
    expect(vars).toEqual({ teamId: "t1", userId: "u1" });
    expect(Boolean(opts?.auth)).toBe(true);
  });

  it("linkTeamUser with no user unlinks (null)", async () => {
    graphqlRequest.mockResolvedValueOnce({ teamLinkUser: "ok" });
    await expect(linkTeamUser("t1")).resolves.toBe("ok");
    const [query, vars, opts] = graphqlRequest.mock.calls[0];
    expect(query).toContain("teamLinkUser");
    expect(vars).toEqual({ teamId: "t1", userId: null });
    expect(Boolean(opts?.auth)).toBe(true);
  });
});
