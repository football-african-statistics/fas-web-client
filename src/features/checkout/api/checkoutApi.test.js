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
