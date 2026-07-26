import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("../../../lib/graphqlClient", async (orig) => ({
  ...(await orig()),
  graphqlRequest: vi.fn(),
}));
import { graphqlRequest } from "../../../lib/graphqlClient";
import { fetchPlayers, createPlayer, updatePlayer, deletePlayer } from "./playersApi";

describe("playersApi", () => {
  beforeEach(() => graphqlRequest.mockReset());

  it("fetchPlayers forwards pagination and does not require auth", async () => {
    graphqlRequest.mockResolvedValueOnce({ players: { items: [{ id: "p1" }], meta: { total: 1 } } });
    const res = await fetchPlayers({ page: 3, limit: 5 });
    expect(res).toEqual({ items: [{ id: "p1" }], meta: { total: 1 } });
    const [, vars, opts] = graphqlRequest.mock.calls[0];
    expect(vars).toEqual({ page: 3, limit: 5 });
    expect(opts?.auth).toBeFalsy();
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

  it("updatePlayer injects the id into the input (UpdatePlayerInput requires it)", async () => {
    graphqlRequest.mockResolvedValueOnce({ playerUpdate: { id: "p1" } });
    await updatePlayer("p1", { shirtNumber: 19 });
    const [, vars] = graphqlRequest.mock.calls[0];
    expect(vars).toMatchObject({ id: "p1", input: { id: "p1", shirtNumber: 19 } });
  });

  it("deletePlayer resolves the boolean result", async () => {
    graphqlRequest.mockResolvedValueOnce({ playerDelete: true });
    await expect(deletePlayer("p1")).resolves.toBe(true);
  });
});
