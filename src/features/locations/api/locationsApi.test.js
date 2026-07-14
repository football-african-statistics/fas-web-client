import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("../../../lib/graphqlClient", async (orig) => ({
  ...(await orig()),
  graphqlRequest: vi.fn(),
}));
import { graphqlRequest } from "../../../lib/graphqlClient";
import {
  fetchCities,
  createCity,
  updateCity,
  deleteCity,
  createStadium,
  updateStadium,
} from "./locationsApi";

describe("locationsApi", () => {
  beforeEach(() => graphqlRequest.mockReset());

  it("fetchCities forwards pagination and does not require auth", async () => {
    graphqlRequest.mockResolvedValueOnce({ cities: { items: [{ id: "c1" }], meta: { total: 1 } } });
    const res = await fetchCities({ page: 2, limit: 10 });
    expect(res).toEqual({ items: [{ id: "c1" }], meta: { total: 1 } });
    const [, vars, opts] = graphqlRequest.mock.calls[0];
    expect(vars).toEqual({ page: 2, limit: 10 });
    expect(opts?.auth).toBeFalsy();
  });

  it("createCity sends { name, countryId } and requires auth", async () => {
    graphqlRequest.mockResolvedValueOnce({ cityCreate: { id: "c1" } });
    await createCity({ name: "Douala", countryId: "co1" });
    const [, vars, opts] = graphqlRequest.mock.calls[0];
    expect(vars.input).toEqual({ name: "Douala", countryId: "co1" });
    expect(opts.auth).toBe(true);
  });

  it("updateCity injects the id into the input (UpdateCityInput requires it)", async () => {
    graphqlRequest.mockResolvedValueOnce({ cityUpdate: { id: "c1" } });
    await updateCity("c1", { name: "Douala" });
    const [, vars] = graphqlRequest.mock.calls[0];
    expect(vars).toMatchObject({ id: "c1", input: { id: "c1", name: "Douala" } });
  });

  it("createStadium forwards the optional capacity and requires auth", async () => {
    graphqlRequest.mockResolvedValueOnce({ stadiumCreate: { id: "s1" } });
    await createStadium({ name: "Japoma", cityId: "c1", capacity: 50000 });
    const [, vars, opts] = graphqlRequest.mock.calls[0];
    expect(vars.input).toEqual({ name: "Japoma", cityId: "c1", capacity: 50000 });
    expect(opts.auth).toBe(true);
  });

  it("updateStadium injects the id into the input", async () => {
    graphqlRequest.mockResolvedValueOnce({ stadiumUpdate: { id: "s1" } });
    await updateStadium("s1", { capacity: 60000 });
    const [, vars] = graphqlRequest.mock.calls[0];
    expect(vars).toMatchObject({ id: "s1", input: { id: "s1", capacity: 60000 } });
  });

  it("deleteCity resolves the boolean result", async () => {
    graphqlRequest.mockResolvedValueOnce({ cityDelete: true });
    await expect(deleteCity("c1")).resolves.toBe(true);
  });
});
