import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("../../../lib/graphqlClient", async (orig) => ({
  ...(await orig()),
  graphqlRequest: vi.fn(),
}));
import { graphqlRequest } from "../../../lib/graphqlClient";
import {
  fetchSquadCallUps,
  fetchSquadCallUp,
  createSquadCallUp,
  addSquadCallUpPlayer,
  removeSquadCallUpPlayer,
  publishSquadCallUp,
} from "./squadsApi";

describe("squadsApi", () => {
  beforeEach(() => graphqlRequest.mockReset());

  it("fetchSquadCallUps is public and forwards publishedOnly", async () => {
    graphqlRequest.mockResolvedValueOnce({ squadCallUps: "ok" });
    await expect(fetchSquadCallUps("t1", { publishedOnly: true })).resolves.toBe("ok");
    const [query, vars, opts] = graphqlRequest.mock.calls[0];
    expect(query).toContain("squadCallUps");
    expect(vars).toEqual({ teamId: "t1", publishedOnly: true });
    expect(Boolean(opts?.auth)).toBe(false);
  });

  it("fetchSquadCallUp by id", async () => {
    graphqlRequest.mockResolvedValueOnce({ squadCallUp: "ok" });
    await expect(fetchSquadCallUp("cu1")).resolves.toBe("ok");
    const [query, vars, opts] = graphqlRequest.mock.calls[0];
    expect(query).toContain("squadCallUp");
    expect(vars).toEqual({ id: "cu1" });
    expect(Boolean(opts?.auth)).toBe(false);
  });

  it("createSquadCallUp converts window dates to ISO DateTime", async () => {
    graphqlRequest.mockResolvedValueOnce({ squadCallUpCreate: "ok" });
    await expect(createSquadCallUp({ teamId: "t1", title: "AFCON", windowStart: "2026-11-01" })).resolves.toBe("ok");
    const [query, vars, opts] = graphqlRequest.mock.calls[0];
    expect(query).toContain("squadCallUpCreate");
    expect(vars).toEqual({ input: { teamId: "t1", title: "AFCON", windowStart: "2026-11-01T00:00:00.000Z" } });
    expect(Boolean(opts?.auth)).toBe(true);
  });

  it("addSquadCallUpPlayer wraps input", async () => {
    graphqlRequest.mockResolvedValueOnce({ squadCallUpAddPlayer: "ok" });
    await expect(addSquadCallUpPlayer({ callUpId: "cu1", playerId: "p1", isCaptain: true })).resolves.toBe("ok");
    const [query, vars, opts] = graphqlRequest.mock.calls[0];
    expect(query).toContain("squadCallUpAddPlayer");
    expect(vars).toEqual({ input: { callUpId: "cu1", playerId: "p1", isCaptain: true } });
    expect(Boolean(opts?.auth)).toBe(true);
  });

  it("removeSquadCallUpPlayer sends the call-up row id", async () => {
    graphqlRequest.mockResolvedValueOnce({ squadCallUpRemovePlayer: "ok" });
    await expect(removeSquadCallUpPlayer("row1")).resolves.toBe("ok");
    const [query, vars, opts] = graphqlRequest.mock.calls[0];
    expect(query).toContain("squadCallUpRemovePlayer");
    expect(vars).toEqual({ callUpPlayerId: "row1" });
    expect(Boolean(opts?.auth)).toBe(true);
  });

  it("publishSquadCallUp sends the id", async () => {
    graphqlRequest.mockResolvedValueOnce({ squadCallUpPublish: "ok" });
    await expect(publishSquadCallUp("cu1")).resolves.toBe("ok");
    const [query, vars, opts] = graphqlRequest.mock.calls[0];
    expect(query).toContain("squadCallUpPublish");
    expect(vars).toEqual({ id: "cu1" });
    expect(Boolean(opts?.auth)).toBe(true);
  });
});
