import { describe, it, expect } from "vitest";
import { MOCK_USERS, authenticate, DEMO_PASSWORD } from "./mockUsers";
import { ROLES } from "./roles";

describe("mock auth directory", () => {
  it("provides one demo account per role", () => {
    const roles = MOCK_USERS.map((u) => u.role);
    // MEMBER (suscriptor o usuario público de la API) no tiene panel ni cuenta demo.
    for (const role of Object.values(ROLES).filter((r) => r !== ROLES.MEMBER)) {
      expect(roles).toContain(role);
    }
  });

  it("authenticates a valid email + demo password", () => {
    const user = authenticate("player@fas.africa", DEMO_PASSWORD);
    expect(user).toMatchObject({ role: ROLES.PLAYER, email: "player@fas.africa" });
  });

  it("is case-insensitive and trims the email", () => {
    expect(authenticate("  PLAYER@fas.africa ", DEMO_PASSWORD)).not.toBeNull();
  });

  it("rejects a wrong password", () => {
    expect(authenticate("player@fas.africa", "nope")).toBeNull();
  });

  it("rejects an unknown email", () => {
    expect(authenticate("nobody@fas.africa", DEMO_PASSWORD)).toBeNull();
  });

  it("does not leak the password field", () => {
    const user = authenticate("coach@fas.africa", DEMO_PASSWORD);
    expect(user).not.toHaveProperty("password");
  });
});
