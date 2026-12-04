import { describe, it, expect } from "vitest";
import { COUNTRY_LEAGUES, findClubAnywhere } from "./countryLeagues";
import { nationalPlayersFrom } from "../../abroad/data/abroad";
import { nationalityIso2 } from "../../../lib/nationality";
import NATIONAL_SQUADS from "../../nationalTeams/data/nationalSquads.json";

describe("findClubAnywhere (enlazar un club por su nombre)", () => {
  it("finds every league club by its own name in its own country", () => {
    const wrong = [];
    for (const [iso, c] of Object.entries(COUNTRY_LEAGUES)) for (const l of c.leagues) for (const [n] of l.teams) {
      const r = findClubAnywhere(n, { prefer: iso });
      if (r?.iso !== iso || r.club.name !== n) wrong.push(`${iso} ${n}`);
    }
    expect(wrong).toEqual([]);
  });

  it("only looks in the club's country when it is known", () => {
    expect(findClubAnywhere("Al-Hilal", { iso: "SD" })).toMatchObject({ iso: "SD", club: { name: "Al-Hilal" } });
    expect(findClubAnywhere("Young Africans", { iso: "TZ" })?.iso).toBe("TZ");
    expect(findClubAnywhere("Vision", { iso: "BI" })).toBeNull(); // no está en la liga de Burundi: sin enlace, no el Vision FC de Ghana
  });

  it("recognises official names and suffixes", () => {
    expect(findClubAnywhere("Rangers International", { prefer: "NG" })?.club.name).toBe("Enugu Rangers");
    expect(findClubAnywhere("Enyimba F.C.")).toMatchObject({ iso: "NG", club: { name: "Enyimba" } });
  });

  it("gives no link when the name is ambiguous between countries", () => {
    expect(findClubAnywhere("Al-Hilal")).toBeNull();
    expect(findClubAnywhere("AS Douanes")).toBeNull();
  });

  it("never links a national-team player to a club of another country", () => {
    const wrong = nationalPlayersFrom(NATIONAL_SQUADS).filter((p) => p.african && nationalityIso2(p.clubNat) && nationalityIso2(p.clubNat) !== p.african.iso);
    expect(wrong.map((p) => `${p.name}: ${p.club} → ${p.african.iso}`)).toEqual([]);
  });
});
