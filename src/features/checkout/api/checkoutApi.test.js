import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("../../../lib/graphqlClient", async (orig) => ({
  ...(await orig()),
  graphqlRequest: vi.fn(),
}));
import { graphqlRequest } from "../../../lib/graphqlClient";
import {
  createPlan,
  createCategory,
  fetchUserSubscriptions,
  createUserSubscription,
  refundSubscription,
  updatePlan,
  deletePlan,
  updateCategory,
  deleteCategory,
} from "./checkoutApi";

describe("checkoutApi — administration", () => {
  beforeEach(() => graphqlRequest.mockReset());

  it("createPlan and createCategory send the input and require auth", async () => {
    graphqlRequest.mockResolvedValueOnce({ subscriptionPlanCreate: { id: "pl1" } });
    await createPlan({ categoryId: "c1", code: "CLUB", name: "Clubs", priceAnnual: 500 });
    expect(graphqlRequest.mock.calls[0][1].input).toEqual({ categoryId: "c1", code: "CLUB", name: "Clubs", priceAnnual: 500 });
    expect(graphqlRequest.mock.calls[0][2].auth).toBe(true);

    graphqlRequest.mockResolvedValueOnce({ subscriptionCategoryCreate: { id: "c1" } });
    await createCategory({ code: "CLUBS", displayName: "Clubs" });
    expect(graphqlRequest.mock.calls[1][2].auth).toBe(true);
  });

  it("fetchUserSubscriptions requires auth and passes the userId", async () => {
    graphqlRequest.mockResolvedValueOnce({ userSubscriptions: { items: [], meta: { total: 0 } } });
    await fetchUserSubscriptions("u1", { limit: 50 });
    const [, vars, opts] = graphqlRequest.mock.calls[0];
    expect(vars).toEqual({ userId: "u1", page: 1, limit: 50 });
    expect(opts.auth).toBe(true);
  });

  it("createUserSubscription keeps String dates (not DateTime)", async () => {
    graphqlRequest.mockResolvedValueOnce({ userSubscriptionCreate: { id: "s1" } });
    await createUserSubscription({ userId: "u1", planId: "pl1", startDate: "2026-01-01", endDate: "2026-12-31" });
    expect(graphqlRequest.mock.calls[0][1].input.startDate).toBe("2026-01-01");
  });

  it("refundSubscription sends id + reason", async () => {
    graphqlRequest.mockResolvedValueOnce({ subscriptionRefund: true });
    await expect(refundSubscription("s1", "Duplicate charge")).resolves.toBe(true);
    expect(graphqlRequest.mock.calls[0][1]).toEqual({ subscriptionId: "s1", reason: "Duplicate charge" });
  });
});

describe("checkoutApi — edición de planes y categorías", () => {
  beforeEach(() => graphqlRequest.mockReset());

  it("updatePlan puts the id inside input", async () => {
    graphqlRequest.mockResolvedValueOnce({ subscriptionPlanUpdate: "ok" });
    await expect(updatePlan("pl1", { priceAnnual: 600 })).resolves.toBe("ok");
    const [query, vars, opts] = graphqlRequest.mock.calls[0];
    expect(query).toContain("subscriptionPlanUpdate");
    expect(vars).toEqual({ input: { id: "pl1", priceAnnual: 600 } });
    expect(Boolean(opts?.auth)).toBe(true);
  });

  it("deletePlan sends the id", async () => {
    graphqlRequest.mockResolvedValueOnce({ subscriptionPlanDelete: "ok" });
    await expect(deletePlan("pl1")).resolves.toBe("ok");
    const [query, vars, opts] = graphqlRequest.mock.calls[0];
    expect(query).toContain("subscriptionPlanDelete");
    expect(vars).toEqual({ id: "pl1" });
    expect(Boolean(opts?.auth)).toBe(true);
  });

  it("updateCategory puts the id inside input", async () => {
    graphqlRequest.mockResolvedValueOnce({ subscriptionCategoryUpdate: "ok" });
    await expect(updateCategory("c1", { displayName: "Clubs" })).resolves.toBe("ok");
    const [query, vars, opts] = graphqlRequest.mock.calls[0];
    expect(query).toContain("subscriptionCategoryUpdate");
    expect(vars).toEqual({ input: { id: "c1", displayName: "Clubs" } });
    expect(Boolean(opts?.auth)).toBe(true);
  });

  it("deleteCategory sends the id", async () => {
    graphqlRequest.mockResolvedValueOnce({ subscriptionCategoryDelete: "ok" });
    await expect(deleteCategory("c1")).resolves.toBe("ok");
    const [query, vars, opts] = graphqlRequest.mock.calls[0];
    expect(query).toContain("subscriptionCategoryDelete");
    expect(vars).toEqual({ id: "c1" });
    expect(Boolean(opts?.auth)).toBe(true);
  });
});
