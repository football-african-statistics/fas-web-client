import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, userEvent, waitFor, act } from "../../../test/test-utils";
import { mockGraphqlByOperation, list } from "../../../test/graphqlMock";

vi.mock("../../../lib/graphqlClient", async (orig) => ({
  ...(await orig()),
  graphqlRequest: vi.fn(),
}));
// El aviso en tiempo real no existe en la API: sin WebSocket en los tests.
vi.mock("../hooks/useMediaStatus", () => ({ useMediaStatus: () => ({ error: null, isConnected: false }) }));
import { graphqlRequest } from "../../../lib/graphqlClient";
import MediaManager from "./MediaManager";

const video = (over) => ({
  id: "v1",
  ownerType: "TEAM",
  ownerId: "t1",
  kind: "VIDEO",
  status: "APPROVED",
  avStatus: "CLEAN",
  transcodeStatus: "TRANSCODING",
  caption: "Highlights",
  originalFilename: "highlights.mp4",
  contentType: "video/mp4",
  url: null,
  uploadedBy: "u1",
  createdAt: "2026-11-24T08:00:00.000Z",
  ...over,
});

const syncCalls = () => graphqlRequest.mock.calls.filter((c) => c[0].includes("mutation MediaAssetSyncTranscode"));

describe("MediaManager · transcoding status", () => {
  let current;
  beforeEach(() => {
    current = video();
    graphqlRequest.mockReset();
    mockGraphqlByOperation(graphqlRequest, {
      MediaAssets: () => ({ mediaAssets: list([current]) }),
      MediaAssetSyncTranscode: (v) => {
        current = video({ id: v.id, transcodeStatus: "READY" });
        return { mediaAssetSyncTranscode: current };
      },
    });
  });
  afterEach(() => vi.useRealTimers());

  it("checks a transcoding video with MediaConvert and shows it as ready", async () => {
    render(<MediaManager />);
    await userEvent.click(await screen.findByRole("button", { name: "↻ Check status" }));

    expect(syncCalls()).toHaveLength(1);
    expect(syncCalls()[0][1]).toEqual({ id: "v1" });
    expect(syncCalls()[0][2]).toEqual({ auth: true });
    expect(await screen.findByRole("status")).toHaveTextContent("“Highlights” is ready to play.");
    expect(await screen.findByRole("button", { name: "▶ Play" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "↻ Check status" })).not.toBeInTheDocument();
  });

  it("reports a failed transcode", async () => {
    mockGraphqlByOperation(graphqlRequest, {
      MediaAssets: () => ({ mediaAssets: list([current]) }),
      MediaAssetSyncTranscode: () => ({ mediaAssetSyncTranscode: video({ transcodeStatus: "FAILED" }) }),
    });
    render(<MediaManager />);
    await userEvent.click(await screen.findByRole("button", { name: "↻ Check status" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Transcoding failed for “Highlights”.");
  });

  it("syncs transcoding videos in the background while they are in progress", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    render(<MediaManager />);
    await screen.findByRole("button", { name: "↻ Check status" });
    expect(syncCalls()).toHaveLength(0);

    await act(async () => { await vi.advanceTimersByTimeAsync(8000); });
    await waitFor(() => expect(syncCalls()).toHaveLength(1));
    expect(await screen.findByRole("button", { name: "▶ Play" })).toBeInTheDocument();

    // Ya en READY: el sondeo se detiene.
    await act(async () => { await vi.advanceTimersByTimeAsync(16000); });
    expect(syncCalls()).toHaveLength(1);
  });
});
