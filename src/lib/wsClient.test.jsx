import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, act } from "@testing-library/react";

const subscribe = vi.fn();
const listeners = new Map();
const client = {
  on: vi.fn((event, cb) => {
    listeners.set(event, cb);
    return () => listeners.delete(event);
  }),
  subscribe,
  dispose: vi.fn(),
};

vi.mock("graphql-ws", () => ({
  createClient: () => client,
}));
let token = "token-1";
let claims = { sub: "sub-1" };
vi.mock("./authToken", () => ({
  getIdToken: () => token,
  getIdTokenClaims: () => claims,
}));

import { useSubscription } from "./wsClient";

describe("useSubscription", () => {
  beforeEach(() => {
    subscribe.mockReset();
    listeners.clear();
    client.on.mockClear();
    client.dispose.mockClear();
    token = "token-1";
    claims = { sub: "sub-1" };
  });

  it("subscribes with the auth token and forwards updates", () => {
    const onNext = vi.fn();
    subscribe.mockReturnValue(vi.fn());
    renderHook(() =>
      useSubscription("subscription S { x }", { id: 1 }, { enabled: true, onNext }),
    );

    expect(subscribe).toHaveBeenCalledWith(
      { query: "subscription S { x }", variables: { id: 1 } },
      expect.objectContaining({ next: expect.any(Function) }),
    );

    const sink = subscribe.mock.calls[0][1];
    act(() => sink.next({ data: { x: 42 } }));
    expect(onNext).toHaveBeenCalledWith({ x: 42 });

    act(() => listeners.get("connected")());
    expect(client.on).toHaveBeenCalledWith("connected", expect.any(Function));
  });

  it("unsubscribes and removes socket listeners on unmount", () => {
    const unsubscribe = vi.fn();
    subscribe.mockReturnValue(unsubscribe);
    const { unmount } = renderHook(() => useSubscription("subscription S { x }"));
    unmount();
    expect(unsubscribe).toHaveBeenCalled();
    expect(listeners.size).toBe(0);
  });

  it("disposes the previous socket when the token identity changes", () => {
    subscribe.mockReturnValue(vi.fn());
    renderHook(() => useSubscription("subscription S { x }"));

    token = "token-2";
    claims = { sub: "sub-2" };
    renderHook(() => useSubscription("subscription S { x }"));

    expect(client.dispose).toHaveBeenCalled();
  });
});