import { describe, it, expect } from "vitest";
import { nationalPlayerProfile } from "./nationalPlayerProfile";

const p = { name: "Test Player Name", pos: "MF", born: "1998-03-02", caps: 23, goals: 4, no: 8, club: "Some FC" };

describe("nationalPlayerProfile", () => {
  it("keeps the call-up's real data and never invents private or international data", () => {
    const x = nationalPlayerProfile({ p, iso: "NG", gender: "men" });
    expect([x.firstName, x.lastName]).toEqual(["Test", "Player Name"]);
    expect(x).toMatchObject({ born: "1998-03-02", nat: "NG", seniorCaps: 23, pos: "MF", no: 8 });
    expect(x.otherNats).toEqual([]);
    expect(x.youthCaps).toBeNull();
    expect(x.married).toBe(false);
    expect(x.children).toBeNull();
    expect(x.previousClubs).toEqual([]);
    expect(x.email).toBe("test.player-name@somefc.example");
    expect(x.phone).toMatch(/^\+234 000 000 000$/);
    expect(x.mock).toEqual(expect.arrayContaining(["height", "weight", "foot", "contractUntil"]));
    expect(nationalPlayerProfile({ p, iso: "NG", gender: "men" })).toEqual(x); // determinista
  });

  it("uses the league player's Wikipedia/Wikidata data when they play in an African league", () => {
    const real = { givenName: "Test", familyName: "Name", birthPlace: "Lagos, Nigeria", height: 181, weight: 76, nats: ["NG", "GB"], married: true, children: 2, clubs: [["Old FC", 2016, 2020, 50, 3], ["Club X", 2020, null, 60, 5]] };
    const x = nationalPlayerProfile({ p: { ...p, african: { iso: "NG", name: "Club X" } }, iso: "NG", gender: "men", real });
    expect(x).toMatchObject({ firstName: "Test", lastName: "Name", birthPlace: "Lagos, Nigeria", height: 181, weight: 76, married: true, children: 2 });
    expect(x.otherNats).toEqual(["GB"]);
    expect(x.previousClubs).toEqual(["Old FC"]);
    expect(x.mock).not.toContain("height");
  });

  it("gives women generated heights about 12 cm lower", () => {
    const men = nationalPlayerProfile({ p, iso: "NG", gender: "men" }).height;
    const women = nationalPlayerProfile({ p, iso: "NG", gender: "women" }).height;
    expect(men).toBeGreaterThanOrEqual(168);
    expect(women).toBeLessThanOrEqual(172);
  });
});
