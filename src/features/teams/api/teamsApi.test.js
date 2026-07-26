import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("../../../lib/graphqlClient", async (orig) => ({
  ...(await orig()),
  graphqlRequest: vi.fn(),
}));
import { graphqlRequest } from "../../../lib/graphqlClient";
import {
  fetchTeams,
  createTeam,
  updateTeam,
  deleteTeam,
  fetchFeaturedTeams,
  createFeaturedTeam,
  updateFeaturedTeam,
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

  it("createTeam sends the input and requires auth", async () => {
    graphqlRequest.mockResolvedValueOnce({ teamCreate: { id: "t1" } });
    await createTeam({ name: "Wydad AC", federationId: "f1" });
    const [, vars, opts] = graphqlRequest.mock.calls[0];
    expect(vars.input).toEqual({ name: "Wydad AC", federationId: "f1" });
    expect(opts.auth).toBe(true);
  });

  it("updateTeam injects the id into the input (UpdateTeamInput requires it)", async () => {
    graphqlRequest.mockResolvedValueOnce({ teamUpdate: { id: "t1" } });
    await updateTeam("t1", { name: "New name" });
    const [, vars] = graphqlRequest.mock.calls[0];
    expect(vars).toMatchObject({ id: "t1", input: { id: "t1", name: "New name" } });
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

  it("updateFeaturedTeam injects the id into the input", async () => {
    graphqlRequest.mockResolvedValueOnce({ featuredTeamUpdate: { id: "ft1" } });
    await updateFeaturedTeam("ft1", { isActive: false });
    const [, vars] = graphqlRequest.mock.calls[0];
    expect(vars).toMatchObject({ id: "ft1", input: { id: "ft1", isActive: false } });
  });
});
