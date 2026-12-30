import { describe, it, expect, beforeEach } from "vitest";
import reducer, {
  SEED,
  addCountry, removeCountry,
  addLeague, addClub, addPlayer, removePlayer,
  addClient,
  clubByOwner, playerByAccount, careerForPlayer, playersByClub, clientsByAgent,
} from "./dataSlice";

const fresh = () => ({
  ...structuredClone(SEED),
  countries: [{ id: "eg", name: "Egypt", code: "EG", confederation: "CAF" }],
  leagues: [{ id: "epl", name: "Egyptian Premier League", countryId: "eg", division: 1 }],
  clubs: [{ id: "ahly", name: "Al Ahly SC", leagueId: "epl", ownerEmail: "club@fas.africa" }],
  players: [{ id: "mane", name: "Sadio Mané", clubId: "ahly", accountEmail: "player@fas.africa" }],
  clients: [{ id: "cl1", agentEmail: "agent@fas.africa", playerId: "mane" }],
});
const root = (data) => ({ data });

describe("dataSlice", () => {
  beforeEach(() => localStorage.clear());

  it("adds a country with an id and uppercased code", () => {
    const state = reducer(fresh(), addCountry({ name: "Morocco", code: "ma" }));
    const added = state.countries.find((c) => c.name === "Morocco");
    expect(added).toBeTruthy();
    expect(added.code).toBe("MA");
    expect(added.id).toBeTruthy();
  });

  it("adds leagues, clubs and players", () => {
    let state = reducer(fresh(), addLeague({ name: "Botola", countryId: "eg", division: "2" }));
    const league = state.leagues.find((l) => l.name === "Botola");
    expect(league.division).toBe(2);

    state = reducer(state, addClub({ name: "Wydad", leagueId: league.id }));
    const club = state.clubs.find((c) => c.name === "Wydad");
    expect(club.id).toBeTruthy();

    state = reducer(state, addPlayer({ name: "Yamiq", clubId: club.id, position: "DF", number: "5" }));
    expect(playersByClub(root(state), club.id)).toHaveLength(1);
  });

  it("cascades deletes from country → leagues → clubs → players", () => {
    const state = reducer(fresh(), removeCountry("eg"));
    expect(state.countries.some((c) => c.id === "eg")).toBe(false);
    expect(state.leagues.some((l) => l.countryId === "eg")).toBe(false);
    expect(state.clubs.some((c) => c.id === "ahly")).toBe(false); // Al Ahly was in an Egyptian league
    expect(state.players.some((p) => p.id === "mane")).toBe(false);
  });

  it("resolves the player → club → league → country chain", () => {
    const player = playerByAccount(root(fresh()), "player@fas.africa");
    expect(player.name).toBe("Sadio Mané");
    const chain = careerForPlayer(root(fresh()), player);
    expect(chain.club.name).toBe("Al Ahly SC");
    expect(chain.league.name).toBe("Egyptian Premier League");
    expect(chain.country.name).toBe("Egypt");
  });

  it("links a club to its owner account", () => {
    expect(clubByOwner(root(fresh()), "club@fas.africa").id).toBe("ahly");
  });

  it("removing a player also removes their agent client link", () => {
    const state = reducer(fresh(), removePlayer("mane"));
    expect(clientsByAgent(root(state), "agent@fas.africa")).toHaveLength(0);
  });

  it("does not duplicate an agent client", () => {
    let state = reducer(fresh(), addClient({ agentEmail: "agent@fas.africa", playerId: "sherif" }));
    state = reducer(state, addClient({ agentEmail: "agent@fas.africa", playerId: "sherif" }));
    expect(clientsByAgent(root(state), "agent@fas.africa").filter((c) => c.playerId === "sherif")).toHaveLength(1);
  });
});
