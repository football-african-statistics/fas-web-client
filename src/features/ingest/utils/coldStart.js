/** Cold-start UX thresholds for the OCR worker (Modal scales to zero). */
export const COLD_START_NOTICE_MS = 20_000;
export const COLD_START_ESTIMATE_SECONDS = 60;

/** Returns true once a running OCR job should explain the cold-start delay. */
export function shouldShowColdStartNotice(elapsedMs, status) {
  return ["UPLOADED", "PROCESSING"].includes(status) && elapsedMs >= COLD_START_NOTICE_MS;
}

/** Normalizes backend progress statuses to the canonical DocumentStatus values. */
export function normalizeIngestStatus(status) {
  const aliases = {
    OCR_SUBMITTED: "PROCESSING",
    OCR_COMPLETED: "EXTRACTED",
    READY_FOR_REVIEW: "REVIEW",
  };
  return aliases[status] ?? status;
}

/** Terminal states have distinct meanings and must not be conflated. */
export function isTerminalIngestStatus(status) {
  return ["REVIEW", "APPROVED", "REJECTED", "POOR_QUALITY", "FAILED"].includes(status);
}
