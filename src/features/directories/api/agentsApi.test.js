import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("../../../lib/graphqlClient", () => ({ graphqlRequest: vi.fn() }));

import { graphqlRequest } from "../../../lib/graphqlClient";
import { fetchAgents, fetchAgent, fetchAgentContacts } from "./agentsApi";

describe("agentsApi", () => {
  beforeEach(() => graphqlRequest.mockReset());

  it("requests the public agents page with filters and pagination", async () => {
    graphqlRequest.mockResolvedValue({
      agents: {
        items: [{ id: "a1", name: "Hassan Ali", licenseNumber: "FIFA-2025-EG-1234", licenseStatus: "LICENSED", countryCode: "EG", nationality: "EG" }],
        meta: { total: 1, page: 1, limit: 200, totalPages: 1, hasNextPage: false, hasPreviousPage: false },
      },
    });
    const result = await fetchAgents({ countryCode: "eg", licenseStatus: "licensed", name: " hassan " });
    expect(graphqlRequest).toHaveBeenCalledWith(
      expect.stringContaining("query Agents"),
      { page: 1, limit: 100, name: "hassan", countryCode: "EG", licenseStatus: "LICENSED" },
      { auth: false, signal: undefined },
    );
    expect(result.items).toHaveLength(1);
    expect(result.meta.total).toBe(1);
  });

  it("loads a single public agent", async () => {
    graphqlRequest.mockResolvedValue({ agent: { id: "a1", name: "Hassan Ali" } });
    await expect(fetchAgent("a1")).resolves.toMatchObject({ id: "a1", name: "Hassan Ali" });
    expect(graphqlRequest).toHaveBeenCalledWith(expect.stringContaining("query Agent"), { id: "a1" }, { auth: false, signal: undefined });
  });

  it("requests contacts with authentication and skips empty id lists", async () => {
    graphqlRequest.mockResolvedValue({ agentContacts: [{ agentId: "a1", email: "a@b.com", phone: null }] });
    await expect(fetchAgentContacts(["a1"])).resolves.toEqual([{ agentId: "a1", email: "a@b.com", phone: null }]);
    expect(graphqlRequest).toHaveBeenCalledWith(expect.stringContaining("query AgentContacts"), { ids: ["a1"] }, { auth: true, signal: undefined });
    graphqlRequest.mockClear();
    await expect(fetchAgentContacts([])).resolves.toEqual([]);
    expect(graphqlRequest).not.toHaveBeenCalled();
  });
});
