import { describe, it, expect } from "vitest";
import { hasRealCounters } from "./useAfricaCountries";

const row = (isoCode, totalClubs, totalPlayers, totalDivisions) => ({ isoCode, totalClubs, totalPlayers, totalDivisions });

describe("hasRealCounters", () => {
  it("ignora el relleno uniforme de continentMap (misma terna en todos los países)", () => {
    const rows = [row("DZ", 100, 200, 5), row("DZ", 100, 200, 5), row("NG", 100, 200, 5), row("GH", 100, 200, 5)];
    expect(hasRealCounters(rows)).toBe(false);
  });

  it("acepta contadores que varían entre países", () => {
    expect(hasRealCounters([row("DZ", 18, 460, 3), row("NG", 20, 500, 4)])).toBe(true);
  });

  it("con un solo país no puede saber si es relleno y lo acepta", () => {
    expect(hasRealCounters([row("NG", 8, 88, 1)])).toBe(true);
  });
});
