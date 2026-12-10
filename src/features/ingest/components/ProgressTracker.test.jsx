import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { act, render, screen } from "../../../test/test-utils";
import { COLD_START_NOTICE_MS } from "../utils/coldStart";

const mutate = vi.fn();
let mockProgress = { status: "PROCESSING", message: "OCR in queue" };

vi.mock("../hooks/useDocumentProgress", () => ({
  useDocumentProgress: () => ({ progress: mockProgress, error: null, isConnected: true }),
}));
vi.mock("../hooks/useIngest", () => ({
  useProcessDocument: () => ({ mutate, isPending: false, isError: false, error: null }),
}));

import ProgressTracker from "./ProgressTracker";

describe("ProgressTracker OCR states", () => {
  beforeEach(() => {
    mutate.mockClear();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("shows the cold-start notice while OCR is starting", () => {
    vi.useFakeTimers();
    mockProgress = { status: "PROCESSING", message: "Starting OCR" };
    render(<ProgressTracker documentId="doc-1" />);
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    act(() => vi.advanceTimersByTime(COLD_START_NOTICE_MS));
    expect(screen.getByRole("status")).toHaveTextContent(/OCR processor is starting/i);
  });

  it("does not conflate FAILED with poor document quality", () => {
    mockProgress = { status: "FAILED", message: "All retries failed", error: "timeout" };
    render(<ProgressTracker documentId="doc-1" />);
    expect(screen.getByText("Processing failed")).toBeInTheDocument();
    expect(screen.queryByText(/Poor Quality/i)).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Retry processing/i })).toBeInTheDocument();
  });

  it("requeues a failed document", async () => {
    mockProgress = { status: "FAILED", message: "All retries failed", error: "timeout" };
    render(<ProgressTracker documentId="doc-1" />);
    const { fireEvent } = await import("@testing-library/react");
    fireEvent.click(screen.getByRole("button", { name: /Retry processing/i }));
    expect(mutate).toHaveBeenCalledWith("doc-1");
  });

  it("keeps poor quality as a separate path without a retry button", () => {
    mockProgress = { status: "POOR_QUALITY", message: "Low quality" };
    render(<ProgressTracker documentId="doc-1" />);
    expect(screen.getByText("Poor Quality")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Retry processing/i })).not.toBeInTheDocument();
  });
});
