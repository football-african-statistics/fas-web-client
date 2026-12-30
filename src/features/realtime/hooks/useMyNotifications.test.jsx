import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Provider } from "react-redux";
import { makeStore } from "../../../app/store/makeStore";
import { authState } from "../../auth/config/authState";

vi.mock("../../../lib/authToken", () => ({
  getIdToken: () => "token-1",
}));

const subscribe = vi.fn();
let connected = false;

vi.mock("../../../lib/wsClient", () => ({
  useSubscription: (query, variables, options) => {
    subscribe(query, variables, options);
    return { error: null, isConnected: Boolean(options.enabled) && connected };
  },
}));

vi.mock("../../../lib/graphqlClient", async (orig) => ({
  ...(await orig()),
  graphqlRequest: vi.fn(),
}));

import { graphqlRequest } from "../../../lib/graphqlClient";
import { useMyNotifications } from "./useMyNotifications";

const wrapperFor = (client, preloadedState = authState("player")) => ({ children }) => (
  <Provider store={makeStore(preloadedState)}>
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  </Provider>
);

const serverNotification = {
  id: "n-1",
  type: "GOAL",
  title: "Goal",
  body: "Goal for Al Ahly",
  data: {},
  readAt: null,
  createdAt: "2026-12-17T10:00:00.000Z",
  unreadCount: 1,
};

describe("useMyNotifications", () => {
  let client;

  beforeEach(() => {
    subscribe.mockClear();
    connected = false;
    client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    graphqlRequest.mockReset();
    graphqlRequest.mockResolvedValue({
      myNotifications: { items: [serverNotification], unreadCount: 1 },
    });
  });

  it("loads durable history and subscribes to the authenticated channel", async () => {
    const { result } = renderHook(() => useMyNotifications(), {
      wrapper: wrapperFor(client),
    });

    await vi.waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(graphqlRequest.mock.calls[0][0]).toContain("query MyNotifications");
    expect(result.current.items).toHaveLength(1);
    expect(result.current.unreadCount).toBe(1);
    const [query, variables, options] = subscribe.mock.calls[0];
    expect(query).toContain("subscription MyNotification");
    expect(query).toContain("myNotification");
    expect(variables).toEqual({});
    expect(options.enabled).toBe(true);
  });

  it("adds live events once and increments unread", async () => {
    const { result } = renderHook(() => useMyNotifications(), {
      wrapper: wrapperFor(client),
    });
    await vi.waitFor(() => expect(result.current.isLoading).toBe(false));
    const invalidate = vi.spyOn(client, "invalidateQueries");

    const onNext = subscribe.mock.calls[0][2].onNext;
    const live = {
      id: "n-2",
      type: "RESULT",
      title: "Full time",
      body: "Al Ahly 2-1 Zamalek",
      data: {},
      createdAt: "2026-12-17T11:00:00.000Z",
    };
    act(() => onNext({ myNotification: live }));
    await vi.waitFor(() => expect(result.current.items[0]?.id).toBe("n-2"));
    expect(result.current.unreadCount).toBe(2);

    act(() => onNext({ myNotification: live }));
    await vi.waitFor(() =>
      expect(result.current.items.filter((item) => item.id === "n-2")).toHaveLength(1),
    );
    expect(result.current.unreadCount).toBe(2);
  });

  it("replaces a corrected notification without duplicating it or changing unread", async () => {
    const { result } = renderHook(() => useMyNotifications(), {
      wrapper: wrapperFor(client),
    });
    await vi.waitFor(() => expect(result.current.isLoading).toBe(false));

    const onNext = subscribe.mock.calls[0][2].onNext;
    act(() =>
      onNext({
        myNotification: {
          id: "n-1",
          type: "GOAL",
          title: "Goal corrected",
          body: "Goal corrected · NPFL · 60'",
          data: {},
          createdAt: "2026-12-17T10:00:00.000Z",
          update: true,
        },
      }),
    );

    await vi.waitFor(() =>
      expect(result.current.items[0]).toMatchObject({
        id: "n-1",
        title: "Goal corrected",
        body: "Goal corrected · NPFL · 60'",
      }),
    );
    expect(result.current.items).toHaveLength(1);
    expect(result.current.unreadCount).toBe(1);
  });

  it("reloads durable history after a reconnect", async () => {
    const { result, rerender } = renderHook(() => useMyNotifications(), {
      wrapper: wrapperFor(client),
    });
    await vi.waitFor(() => expect(result.current.isLoading).toBe(false));
    const invalidate = vi.spyOn(client, "invalidateQueries");

    // first connection: no reconciliation
    connected = true;
    rerender();
    expect(invalidate).not.toHaveBeenCalled();

    // drop the socket
    connected = false;
    rerender();

    // reconnect: reconcile against the durable history
    connected = true;
    rerender();
    await vi.waitFor(() =>
      expect(invalidate).toHaveBeenCalledWith({ queryKey: ["myNotifications"] }),
    );
  });

  it("marks a notification as read without going negative", async () => {
    graphqlRequest.mockImplementation((query) => {
      if (query.includes("mutation MarkNotificationRead")) {
        return Promise.resolve({ markNotificationRead: true });
      }
      return Promise.resolve({
        myNotifications: { items: [serverNotification], unreadCount: 1 },
      });
    });
    const { result } = renderHook(() => useMyNotifications(), {
      wrapper: wrapperFor(client),
    });
    await vi.waitFor(() => expect(result.current.isLoading).toBe(false));

    await act(async () => result.current.markRead("n-1"));
    await vi.waitFor(() => expect(result.current.unreadCount).toBe(0));
    expect(result.current.items[0].readAt).toBeTruthy();
  });

  it("does not query or subscribe when signed out", () => {
    const { result } = renderHook(() => useMyNotifications(), {
      wrapper: wrapperFor(client, authState(null)),
    });
    expect(result.current.items).toEqual([]);
    expect(graphqlRequest).not.toHaveBeenCalled();
    expect(subscribe.mock.calls[0][2].enabled).toBe(false);
  });
});