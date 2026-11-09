import { describe, it, expect } from "vitest";
import { playerHighlights, clipsDuration } from "./playerHighlights";

const match = (id, date, goals = []) => ({ id, date, home: { team: "Us", score: 1 }, away: { team: "Them", score: 0 }, goals, cards: [] });
const extras = (o = {}) => ({ shots: 2, onTarget: 1, keyPasses: 1, dribbles: 3, duelsWon: 4, tackles: 1, interceptions: 1, passes: 30, passesOk: 25, rating: 7, ...o });
const played = [
  { m: match("a", "2026-09-01", [{ side: "h", player: "Me", min: "23", assist: "Mate" }]), home: true, starter: true, minutes: 90, goals: 1, assists: 0, extras: extras({ rating: 8 }) },
  { m: match("b", "2026-09-08"), home: true, starter: false, minutes: 25, goals: 0, assists: 0, extras: extras() },
];

describe("playerHighlights", () => {
  it("uses the real goals, caps stat categories and hides what the position never does", () => {
    const hl = playerHighlights({ name: "Me", club: "Club", pos: "FW", played, perf: null });
    const cat = (k) => hl.categories.find((c) => c.key === k);
    expect(cat("goals").clips.map((c) => [c.x.m.id, c.min])).toEqual([["a", 23]]);
    expect(cat("passes").clips).toHaveLength(10); // 60 pases → tope de 10 clips
    expect(cat("throwIns")?.clips.length ?? 0).toBeLessThanOrEqual(1);
    // Los clips de un suplente caen en sus minutos (66′–90′).
    for (const c of hl.categories.flatMap((x) => x.clips)) if (c.x.m.id === "b") expect(c.min).toBeGreaterThanOrEqual(66);
    expect(hl.best.clips[0].x.m.id).toBe("a");
    expect(hl.report.clips.length).toBeGreaterThan(0);
  });

  it("orders categories by the player's strengths against his position", () => {
    const perf = { metrics: [{ key: "dribbles", score: 95 }, { key: "shots", score: 10 }, { key: "goals", score: 20 }] };
    const hl = playerHighlights({ name: "Me", club: "Club", pos: "FW", played, perf });
    expect(hl.categories[0]).toMatchObject({ key: "accelerations", strength: true });
    expect(hl.categories.find((c) => c.key === "shots").strength).toBe(false);
  });

  it("is deterministic and a goalkeeper gets no off-ball clips", () => {
    const a = playerHighlights({ name: "Me", club: "Club", pos: "GK", played, perf: null });
    const b = playerHighlights({ name: "Me", club: "Club", pos: "GK", played, perf: null });
    expect(a).toEqual(b);
    expect(a.categories.some((c) => c.key === "offBall")).toBe(false);
    expect(clipsDuration([{ dur: 45 }, { dur: 30 }])).toBe("1:15");
  });
});
