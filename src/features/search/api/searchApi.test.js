import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("../../../lib/graphqlClient", async (orig) => ({
  ...(await orig()),
  graphqlRequest: vi.fn(),
}));
import { graphqlRequest } from "../../../lib/graphqlClient";
import {
  globalSearch,
} from "./searchApi";

describe("searchApi", () => {
  beforeEach(() => graphqlRequest.mockReset());

  it("globalSearch is public and forwards query + limit", async () => {
    graphqlRequest.mockResolvedValueOnce({ search: "ok" });
    await expect(globalSearch("ene", { limit: 5 })).resolves.toBe("ok");
    const [query, vars, opts] = graphqlRequest.mock.calls[0];
    expect(query).toContain("search");
    expect(vars).toEqual({ query: "ene", limit: 5 });
    expect(Boolean(opts?.auth)).toBe(false);
  });
});
