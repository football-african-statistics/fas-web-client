import { describe, it, expect, beforeEach } from "vitest";
import reducer, {
  login,
  logout,
  loginStart,
  clearAuthError,
  selectUser,
  selectRole,
  selectIsAuthenticated,
} from "./authSlice";

const initial = { user: null, status: "idle", error: null };

describe("authSlice", () => {
  beforeEach(() => localStorage.clear());

  it("sets loading on loginStart", () => {
    const state = reducer(initial, loginStart());
    expect(state.status).toBe("loading");
  });

  it("logs in with valid credentials", () => {
    const state = reducer(initial, login({ email: "player@fas.africa", password: "fas" }));
    expect(state.user).toMatchObject({ role: "player" });
    expect(state.error).toBeNull();
    expect(JSON.parse(localStorage.getItem("fas.auth.user")).role).toBe("player");
  });

  it("records an error for invalid credentials", () => {
    const state = reducer(initial, login({ email: "player@fas.africa", password: "x" }));
    expect(state.user).toBeNull();
    expect(state.status).toBe("error");
    expect(state.error).toMatch(/Invalid/);
  });

  it("logs out and clears storage", () => {
    const loggedIn = reducer(initial, login({ email: "coach@fas.africa", password: "fas" }));
    const state = reducer(loggedIn, logout());
    expect(state.user).toBeNull();
    expect(localStorage.getItem("fas.auth.user")).toBeNull();
  });

  it("clears the error", () => {
    const errored = reducer(initial, login({ email: "x", password: "y" }));
    const state = reducer(errored, clearAuthError());
    expect(state.error).toBeNull();
    expect(state.status).toBe("idle");
  });

  it("exposes selectors", () => {
    const loggedIn = reducer(initial, login({ email: "agent@fas.africa", password: "fas" }));
    const root = { auth: loggedIn };
    expect(selectIsAuthenticated(root)).toBe(true);
    expect(selectRole(root)).toBe("agent");
    expect(selectUser(root).email).toBe("agent@fas.africa");
  });
});
