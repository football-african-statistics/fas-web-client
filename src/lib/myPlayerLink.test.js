import { describe, it, expect, afterEach } from "vitest";
import { getLinkedPlayerId, setLinkedPlayerId, clearLinkedPlayerId } from "./myPlayerLink";

afterEach(() => localStorage.removeItem("fas.myPlayer"));

describe("myPlayerLink", () => {
  it("returns null when no player is linked", () => {
    expect(getLinkedPlayerId("nobody@fas.africa")).toBeNull();
  });

  it("returns null for a falsy email", () => {
    expect(getLinkedPlayerId(undefined)).toBeNull();
    expect(getLinkedPlayerId(null)).toBeNull();
  });

  it("links and reads back a player id by email", () => {
    setLinkedPlayerId("player@fas.africa", "p1");
    expect(getLinkedPlayerId("player@fas.africa")).toBe("p1");
  });

  it("keeps links for different emails separate", () => {
    setLinkedPlayerId("a@fas.africa", "p1");
    setLinkedPlayerId("b@fas.africa", "p2");
    expect(getLinkedPlayerId("a@fas.africa")).toBe("p1");
    expect(getLinkedPlayerId("b@fas.africa")).toBe("p2");
  });

  it("overwrites a previous link for the same email", () => {
    setLinkedPlayerId("player@fas.africa", "p1");
    setLinkedPlayerId("player@fas.africa", "p2");
    expect(getLinkedPlayerId("player@fas.africa")).toBe("p2");
  });

  it("clears a link", () => {
    setLinkedPlayerId("player@fas.africa", "p1");
    clearLinkedPlayerId("player@fas.africa");
    expect(getLinkedPlayerId("player@fas.africa")).toBeNull();
  });
});
