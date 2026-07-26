import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("../../../lib/graphqlClient", async (orig) => ({
  ...(await orig()),
  graphqlRequest: vi.fn(),
}));
import { graphqlRequest } from "../../../lib/graphqlClient";
import { fetchReferees, createReferee, updateReferee, deleteReferee } from "./officialsApi";

describe("officialsApi", () => {
  beforeEach(() => graphqlRequest.mockReset());

  it("fetchReferees forwards pagination and does not require auth", async () => {
    graphqlRequest.mockResolvedValueOnce({ referees: { items: [{ id: "r1" }], meta: { total: 1 } } });
    const res = await fetchReferees({ page: 1, limit: 20 });
    expect(res).toEqual({ items: [{ id: "r1" }], meta: { total: 1 } });
    const [, , opts] = graphqlRequest.mock.calls[0];
    expect(opts?.auth).toBeFalsy();
  });

  it("createReferee sends the input and requires auth", async () => {
    graphqlRequest.mockResolvedValueOnce({ refereeCreate: { id: "r1" } });
    await createReferee({
      federationId: "f1",
      firstName: "Bakary",
      lastName: "Gassama",
      dateOfBirth: "1979-01-01",
      badgeType: "FIFA",
      nationality: "Gambia",
      city: "Banjul",
    });
    const [, vars, opts] = graphqlRequest.mock.calls[0];
    expect(vars.input).toMatchObject({ firstName: "Bakary", federationId: "f1" });
    expect(opts.auth).toBe(true);
  });

  it("updateReferee passes ONLY input (with id inside) — refereeUpdate has no separate id arg", async () => {
    graphqlRequest.mockResolvedValueOnce({ refereeUpdate: { id: "r1" } });
    await updateReferee("r1", { city: "Serrekunda" });
    const [, vars, opts] = graphqlRequest.mock.calls[0];
    expect(vars).toEqual({ input: { id: "r1", city: "Serrekunda" } });
    expect(vars.id).toBeUndefined();
    expect(opts.auth).toBe(true);
  });

  it("deleteReferee resolves the boolean result", async () => {
    graphqlRequest.mockResolvedValueOnce({ refereeDelete: true });
    await expect(deleteReferee("r1")).resolves.toBe(true);
  });
});
