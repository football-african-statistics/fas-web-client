import { describe, it, expect } from "vitest";
import { authState } from "./authState";
import { ROLES } from "./roles";

describe("authState helper", () => {
  it("signs in as a role's mock user", () => {
    const state = authState("coach");
    expect(state.auth.user.role).toBe(ROLES.COACH);
    expect(state.auth.status).toBe("idle");
  });

  it("accepts a custom user object", () => {
    const state = authState({ id: "x", name: "X", role: ROLES.PLAYER });
    expect(state.auth.user.name).toBe("X");
  });

  it("signs out with null", () => {
    expect(authState(null).auth.user).toBeNull();
    expect(authState().auth.user).toBeNull();
  });
});
