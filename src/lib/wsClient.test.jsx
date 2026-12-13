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
};

vi.mock("graphql-ws", () => ({
  createClient: () => client,
}));
vi.mock("./authToken", () => ({
  getIdToken: () => "token-1",
}));

import { useSubscription } from "./wsClient";

describe("useSubscription", () => {
  beforeEach(() => {
    subscribe.mockReset();
    listeners.clear();
    client.on.mockClear();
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
});