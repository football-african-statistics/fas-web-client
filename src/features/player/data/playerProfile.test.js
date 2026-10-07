import { describe, it, expect } from "vitest";
import { playerProfile } from "./playerProfile";

const base = { iso: "ZA", club: "Mamelodi Sundowns", country: "South Africa" };
const player = { no: "9", pos: "FW", nat: "RSA", name: "Test Player Name" };

describe("playerProfile: name, nationalities and weight", () => {
  it("uses the real Wikidata values when the source has them", () => {
    const p = playerProfile({ ...base, player, real: { givenName: "Test", familyName: "Player Name", nats: ["ZA", "FR"], weight: 74, height: 180 } });
    expect([p.firstName, p.lastName]).toEqual(["Test", "Player Name"]);
    expect(p.otherNats).toEqual(["FR"]); // la principal (RSA = ZA) no se repite
    expect(p.weight).toBe(74);
    expect(p.mock).not.toContain("weight");
  });

  it("splits the shown name, never invents a second nationality, and generates a plausible weight", () => {
    const p = playerProfile({ ...base, player, real: { height: 180 } });
    expect([p.firstName, p.lastName]).toEqual(["Test", "Player Name"]);
    expect(p.otherNats).toEqual([]);
    expect(p.mock).toContain("weight");
    expect(p.weight).toBeGreaterThanOrEqual(69); // IMC 21,5–24,5 con 1,80 m
    expect(p.weight).toBeLessThanOrEqual(80);
    expect(playerProfile({ ...base, player, real: { height: 180 } }).weight).toBe(p.weight); // determinista
  });

  it("splits senior and youth caps, lists previous clubs, and keeps private data unknown", () => {
    const real = {
      wiki: "Test", height: 180,
      national: [["South Africa U20", 2019, 2020, 6, 1], ["South Africa U23", 2021, 2022, 4, 0], ["South Africa A'", 2022, null, 3, 0], ["South Africa", 2023, null, 12, 2]],
      clubs: [["Club A", 2018, 2020, 30, 3], ["Club B", 2020, 2024, 60, 9], ["Club A", 2024, 2025, 10, 1], ["Mamelodi Sundowns F.C.", 2025, null, 20, 4]],
    };
    const p = playerProfile({ ...base, player, real });
    expect(p.seniorCaps).toBe(12);
    expect(p.youthCaps).toBe(10);
    expect(p.previousClubs).toEqual(["Club A", "Club B"]);
    expect(p.married).toBeUndefined();
    expect(p.children).toBeUndefined();
    expect(p.email).toMatch(/^test\.player-name@mamelodisundowns\.example$/);
    // Sin artículo de Wikipedia, las internacionalidades se desconocen.
    expect(playerProfile({ ...base, player }).seniorCaps).toBeNull();
  });

  it("completes the surname from the shown name when Wikidata only has the given name", () => {
    const p = playerProfile({ ...base, player, real: { givenName: "Test" } });
    expect(p.lastName).toBe("Player Name");
  });
});
