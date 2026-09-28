import { describe, it, expect, afterEach } from "vitest";
import { getLinkedRefereeId, setLinkedRefereeId, clearLinkedRefereeId } from "./myRefereeLink";
import { getLinkedPlayerId } from "./myPlayerLink";

afterEach(() => {
  localStorage.removeItem("fas.myReferee");
  localStorage.removeItem("fas.myPlayer");
});

describe("myRefereeLink", () => {
  it("links, reads and clears a referee id by email", () => {
    expect(getLinkedRefereeId("ref@fas.africa")).toBeNull();
    setLinkedRefereeId("ref@fas.africa", "r1");
    expect(getLinkedRefereeId("ref@fas.africa")).toBe("r1");
    clearLinkedRefereeId("ref@fas.africa");
    expect(getLinkedRefereeId("ref@fas.africa")).toBeNull();
  });

  it("is stored separately from the player link", () => {
    setLinkedRefereeId("same@fas.africa", "r1");
    expect(getLinkedPlayerId("same@fas.africa")).toBeNull();
  });
});
