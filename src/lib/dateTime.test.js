import { describe, it, expect } from "vitest";
import { toDateTime, normalizeDates, toDateInput, toDateTimeInput, splitDateTime } from "./dateTime";

describe("dateTime", () => {
  it("toDateTime adds a UTC time to date-only values", () => {
    expect(toDateTime("2026-08-15")).toBe("2026-08-15T00:00:00.000Z");
    expect(toDateTime(new Date("2026-08-15T10:00:00Z"))).toBe("2026-08-15T10:00:00.000Z");
    expect(toDateTime("")).toBeUndefined();
    expect(toDateTime(null)).toBeUndefined();
    expect(toDateTime("not a date")).toBe("not a date");
  });

  it("normalizeDates converts only the given keys and drops empty ones", () => {
    expect(normalizeDates({ a: "2026-01-01", b: "", c: "x" }, ["a", "b"])).toEqual({ a: "2026-01-01T00:00:00.000Z", c: "x" });
    expect(normalizeDates(undefined, ["a"])).toBeUndefined();
  });

  it("toDateInput and toDateTimeInput produce form input values", () => {
    expect(toDateInput("2026-08-15T00:00:00.000Z")).toBe("2026-08-15");
    expect(toDateInput(null)).toBe("");
    const local = new Date(2026, 7, 15, 18, 5);
    expect(toDateTimeInput(local.toISOString())).toBe("2026-08-15T18:05");
    expect(toDateTimeInput("nope")).toBe("");
  });

  it("splitDateTime returns local date and time", () => {
    const local = new Date(2026, 4, 18, 9, 30);
    expect(splitDateTime(local.toISOString())).toEqual({ date: "2026-05-18", time: "09:30" });
    expect(splitDateTime(null)).toEqual({ date: "", time: "" });
  });
});

describe("formatDayMonthYear", () => {
  it("shows a full date as day/month/year without time-zone shifts", async () => {
    const { formatDayMonthYear } = await import("./dateTime");
    expect(formatDayMonthYear("1988-12-17")).toBe("17/12/1988");
    expect(formatDayMonthYear("2001-01-01")).toBe("01/01/2001");
    expect(formatDayMonthYear("1994")).toBe("1994");
    expect(formatDayMonthYear(null)).toBeNull();
  });
});
