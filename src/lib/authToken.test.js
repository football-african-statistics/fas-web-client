import { describe, it, expect, beforeEach } from "vitest";
import {
  setTokens,
  clearTokens,
  getTokens,
  getIdToken,
  getAccessToken,
  getRefreshToken,
  getIdTokenClaims,
  isTokenExpiringSoon,
} from "./authToken";

const makeJwt = (payload) => {
  const header = btoa(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const body = btoa(JSON.stringify(payload));
  return `${header}.${body}.signature`;
};

describe("authToken helper", () => {
  beforeEach(() => {
    clearTokens();
  });

  it("sets and gets tokens correctly", () => {
    const tokens = {
      accessToken: "acc-123",
      idToken: makeJwt({ email: "user@fas.africa", "custom:role": "COACH" }),
      refreshToken: "ref-456",
    };
    setTokens(tokens);

    expect(getAccessToken()).toBe("acc-123");
    expect(getRefreshToken()).toBe("ref-456");
    expect(getIdToken()).toBe(tokens.idToken);
    expect(getTokens()).toEqual(tokens);
  });

  it("decodes idToken claims correctly", () => {
    const claims = {
      sub: "user-sub-1",
      email: "user@fas.africa",
      "custom:role": "COACH",
    };
    setTokens({
      idToken: makeJwt(claims),
    });

    const decoded = getIdTokenClaims();
    expect(decoded.sub).toBe("user-sub-1");
    expect(decoded.email).toBe("user@fas.africa");
    expect(decoded["custom:role"]).toBe("COACH");
  });

  it("correctly identifies expiring and fresh tokens", () => {
    const now = Math.floor(Date.now() / 1000);

    // Expired or expiring within 60s
    setTokens({
      idToken: makeJwt({ exp: now + 30 }),
    });
    expect(isTokenExpiringSoon(120)).toBe(true);

    // Fresh token lasting 1 hour
    setTokens({
      idToken: makeJwt({ exp: now + 3600 }),
    });
    expect(isTokenExpiringSoon(120)).toBe(false);
  });
});
