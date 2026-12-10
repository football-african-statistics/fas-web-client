import { describe, it, expect } from "vitest";
import {
  COLD_START_NOTICE_MS,
  isTerminalIngestStatus,
  normalizeIngestStatus,
  shouldShowColdStartNotice,
} from "./coldStart";

describe("ingest cold start and terminal states", () => {
  it("only shows the cold-start notice after the threshold while OCR is starting", () => {
    expect(shouldShowColdStartNotice(COLD_START_NOTICE_MS - 1, "PROCESSING")).toBe(false);
    expect(shouldShowColdStartNotice(COLD_START_NOTICE_MS, "PROCESSING")).toBe(true);
    expect(shouldShowColdStartNotice(COLD_START_NOTICE_MS, "UPLOADED")).toBe(true);
    expect(shouldShowColdStartNotice(COLD_START_NOTICE_MS, "REVIEW")).toBe(false);
  });

  it("normalizes OCR progress states to canonical DocumentStatus values", () => {
    expect(normalizeIngestStatus("OCR_SUBMITTED")).toBe("PROCESSING");
    expect(normalizeIngestStatus("OCR_COMPLETED")).toBe("EXTRACTED");
    expect(normalizeIngestStatus("READY_FOR_REVIEW")).toBe("REVIEW");
    expect(normalizeIngestStatus("FAILED")).toBe("FAILED");
    expect(normalizeIngestStatus("POOR_QUALITY")).toBe("POOR_QUALITY");
  });

  it("treats FAILED and POOR_QUALITY as distinct terminal states", () => {
    expect(isTerminalIngestStatus("FAILED")).toBe(true);
    expect(isTerminalIngestStatus("POOR_QUALITY")).toBe(true);
    expect(isTerminalIngestStatus("PROCESSING")).toBe(false);
  });
});
