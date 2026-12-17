import { describe, it, expect } from "vitest";
import {
  isTargetId,
  targetsFromFavorites,
  DEFAULT_PREFERENCES,
} from "./useNotificationPreferences";

describe("notification preference helpers", () => {
  it("extracts only backend ids from favorites", () => {
    expect(
      targetsFromFavorites([
        { kind: "league", competitionId: "l-1" },
        { kind: "club", teamId: "c-1" },
        { kind: "player", playerId: "p-1" },
        // Legacy route-only favorites must not become notification targets.
        { kind: "club", refId: "/country/egypt/club/al-ahly" },
        { kind: "player", playerId: "p-1" },
      ]),
    ).toEqual({ leagueIds: ["l-1"], clubIds: ["c-1"], playerIds: ["p-1"] });
  });

  it("validates UUID target ids", () => {
    expect(isTargetId("123e4567-e89b-42d3-a456-426614174000")).toBe(true);
    expect(isTargetId("not-a-uuid")).toBe(false);
  });

  it("keeps defaults for new users", () => {
    expect(DEFAULT_PREFERENCES).toEqual({
      goalsEnabled: true,
      resultsEnabled: true,
      leagueIds: [],
      clubIds: [],
      playerIds: [],
    });
  });
});