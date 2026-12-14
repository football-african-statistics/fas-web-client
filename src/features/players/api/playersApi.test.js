import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("../../../lib/graphqlClient", async (orig) => ({
  ...(await orig()),
  graphqlRequest: vi.fn(),
}));
import { graphqlRequest } from "../../../lib/graphqlClient";
import { fetchPlayers, createPlayer, updatePlayer, deletePlayer, fetchMyPlayer, linkPlayerUser } from "./playersApi";

describe("playersApi", () => {
  beforeEach(() => graphqlRequest.mockReset());

  it("fetchPlayers forwards pagination and does not require auth", async () => {
    graphqlRequest.mockResolvedValueOnce({ players: { items: [{ id: "p1" }], meta: { total: 1 } } });
    const res = await fetchPlayers({ page: 3, limit: 5 });
    expect(res).toEqual({ items: [{ id: "p1" }], meta: { total: 1 } });
    const [, vars, opts] = graphqlRequest.mock.calls[0];
    expect(vars).toEqual({ page: 3, limit: 5, name: null, teamId: null, nationality: null, position: null });
    expect(opts?.auth).toBeFalsy();
  });

  it("fetchPlayers forwards search filters to the API", async () => {
    graphqlRequest.mockResolvedValueOnce({ players: { items: [], meta: { total: 0 } } });
    await fetchPlayers({ page: 1, limit: 15, name: "Youssef", teamId: "t1", nationality: "MAR", position: "FORWARD" });
    const [query, vars] = graphqlRequest.mock.calls[0];
    expect(query).toContain("name: $name");
    expect(query).toContain("teamId: $teamId");
    expect(query).toContain("nationality: $nationality");
    expect(query).toContain("position: $position");
    expect(vars).toEqual({ page: 1, limit: 15, name: "Youssef", teamId: "t1", nationality: "MAR", position: "FORWARD" });
  });

  it("createPlayer sends the input and requires auth", async () => {
    graphqlRequest.mockResolvedValueOnce({ playerCreate: { id: "p1" } });
    await createPlayer({
      firstName: "Youssef",
      lastName: "En-Nesyri",
      dateOfBirth: "1997-06-01",
      nationality: "Morocco",
      position: "Forward",
    });
    const [, vars, opts] = graphqlRequest.mock.calls[0];
    expect(vars.input).toMatchObject({ firstName: "Youssef", position: "Forward" });
    expect(opts.auth).toBe(true);
  });

  it("updatePlayer sends only input, with the id inside (UpdatePlayerInput requires it)", async () => {
    graphqlRequest.mockResolvedValueOnce({ playerUpdate: { id: "p1" } });
    await updatePlayer("p1", { shirtNumber: 19 });
    const [, vars] = graphqlRequest.mock.calls[0];
    expect(vars).toEqual({ input: { id: "p1", shirtNumber: 19 } });
  });

  it("deletePlayer resolves the boolean result", async () => {
    graphqlRequest.mockResolvedValueOnce({ playerDelete: true });
    await expect(deletePlayer("p1")).resolves.toBe(true);
  });
});

describe("playersApi — vínculo cuenta", () => {
  beforeEach(() => graphqlRequest.mockReset());

  it("fetchMyPlayer requires auth", async () => {
    graphqlRequest.mockResolvedValueOnce({ myPlayer: "ok" });
    await expect(fetchMyPlayer()).resolves.toBe("ok");
    const [query, vars, opts] = graphqlRequest.mock.calls[0];
    expect(query).toContain("myPlayer");
    expect(vars).toEqual({});
    expect(Boolean(opts?.auth)).toBe(true);
  });

  it("linkPlayerUser sends playerId + userId", async () => {
    graphqlRequest.mockResolvedValueOnce({ playerLinkUser: "ok" });
    await expect(linkPlayerUser("p1", "u1")).resolves.toBe("ok");
    const [query, vars, opts] = graphqlRequest.mock.calls[0];
    expect(query).toContain("playerLinkUser");
    expect(vars).toEqual({ playerId: "p1", userId: "u1" });
    expect(Boolean(opts?.auth)).toBe(true);
  });
});
