import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useStandingsRealtime } from "./useStandingsRealtime";

const subscribe = vi.fn();
let connected = false;

vi.mock("../../../lib/wsClient", () => ({
  useSubscription: (query, variables, options) => {
    subscribe(query, variables, options);
    return { error: null, isConnected: Boolean(options.enabled) && connected };
  },
}));

const wrapperFor = (client) => ({ children }) => (
  <QueryClientProvider client={client}>{children}</QueryClientProvider>
);

describe("useStandingsRealtime", () => {
  let client;

  beforeEach(() => {
    subscribe.mockClear();
    connected = false;
    client = new QueryClient();
    vi.spyOn(client, "invalidateQueries");
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("subscribes to the real standingsUpdated channel for the stage", () => {
    renderHook(() => useStandingsRealtime("stage-1", { enabled: true }), {
      wrapper: wrapperFor(client),
    });

    expect(subscribe).toHaveBeenCalledTimes(1);
    const [query, variables, options] = subscribe.mock.calls[0];
    expect(query).toContain("standingsUpdated(stageId: $stageId)");
    expect(variables).toEqual({ stageId: "stage-1" });
    expect(options.enabled).toBe(true);
  });

  it("does not subscribe without a stage", () => {
    renderHook(() => useStandingsRealtime(undefined, { enabled: true }), {
      wrapper: wrapperFor(client),
    });
    const [, , options] = subscribe.mock.calls[0];
    expect(options.enabled).toBe(false);
  });

  it("invalidates the read models and highlights on update", () => {
    const onChange = vi.fn();
    const { result } = renderHook(
      () => useStandingsRealtime("stage-1", { onChange }),
      { wrapper: wrapperFor(client) },
    );

    const options = subscribe.mock.calls[0][2];
    act(() => {
      options.onNext({
        standingsUpdated: {
          stageId: "stage-1",
          competitionId: "comp-1",
          updatedAt: "2026-12-13T10:00:00.000Z",
        },
      });
    });

    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({ stageId: "stage-1", competitionId: "comp-1" }),
    );
    expect(result.current.lastUpdate).toMatchObject({ stageId: "stage-1" });
    expect(result.current.highlight).toBe(true);

    const invalidated = client.invalidateQueries.mock.calls.map(([arg]) => arg.queryKey[0]);
    expect(invalidated).toEqual(
      expect.arrayContaining(["standings", "topScorers", "topMinutesPlayers", "topAssists"]),
    );

    act(() => vi.advanceTimersByTime(2500));
    expect(result.current.highlight).toBe(false);
  });

  it("reconciles the read models when the socket reconnects", () => {
    const { rerender } = renderHook(() => useStandingsRealtime("stage-1"), {
      wrapper: wrapperFor(client),
    });
    expect(client.invalidateQueries).not.toHaveBeenCalled();

    connected = true;
    rerender();

    const invalidated = client.invalidateQueries.mock.calls.map(([arg]) => arg.queryKey[0]);
    expect(invalidated).toEqual(
      expect.arrayContaining(["standings", "topScorers", "topMinutesPlayers", "topAssists"]),
    );
  });

  it("ignores updates for a different stage and clears the highlight on stage change", () => {
    const { result, rerender } = renderHook(
      ({ stageId }) => useStandingsRealtime(stageId),
      { wrapper: wrapperFor(client), initialProps: { stageId: "stage-1" } },
    );

    const options = subscribe.mock.calls[0][2];
    act(() => {
      options.onNext({
        standingsUpdated: { stageId: "stage-2", competitionId: "comp-2" },
      });
    });
    expect(result.current.lastUpdate).toBeNull();
    expect(result.current.highlight).toBe(false);

    act(() => {
      options.onNext({
        standingsUpdated: { stageId: "stage-1", competitionId: "comp-1" },
      });
    });
    expect(result.current.lastUpdate).toMatchObject({ stageId: "stage-1" });

    rerender({ stageId: "stage-3" });
    expect(result.current.lastUpdate).toBeNull();
    expect(result.current.highlight).toBe(false);
    expect(subscribe).toHaveBeenLastCalledWith(
      expect.any(String),
      { stageId: "stage-3" },
      expect.objectContaining({ enabled: true }),
    );
  });
});