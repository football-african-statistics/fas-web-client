import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useLiveStandings } from "./useLiveStandings";

const initial = [
  { name: "A", pts: 1, pos: 1 },
  { name: "B", pts: 1, pos: 2 },
];

describe("useLiveStandings (demo-only fallback)", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.spyOn(Math, "random").mockReturnValue(0);
  });
  afterEach(() => {
    vi.useRealTimers();
    Math.random.mockRestore();
  });

  it("does not mutate the table when disabled", () => {
    const { result } = renderHook(() => useLiveStandings(initial, { enabled: false }));
    act(() => vi.advanceTimersByTime(10000));
    expect(result.current.rows).toEqual(initial);
    expect(result.current.changed).toBeNull();
  });

  it("simulates updates only when enabled", () => {
    const { result } = renderHook(() => useLiveStandings(initial, { enabled: true, intervalMs: 1000 }));
    act(() => vi.advanceTimersByTime(1000));
    expect(result.current.changed).toBe("A");
    expect(result.current.rows[0].pts).toBeGreaterThan(1);
  });
});