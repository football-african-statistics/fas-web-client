import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "../../../test/test-utils";
import InternalAccessGate from "./InternalAccessGate";

vi.mock("../../../lib/authToken", () => ({
  getIdToken: vi.fn(),
  getIdTokenClaims: vi.fn(),
}));
vi.mock("../api/authApi", async (orig) => ({
  ...(await orig()),
  fetchMyEditorAccess: vi.fn(),
}));

import { getIdToken, getIdTokenClaims } from "../../../lib/authToken";
import { fetchMyEditorAccess } from "../api/authApi";
import { authState } from "../config/authState";

describe("InternalAccessGate", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("does not render internal content without a real id token", () => {
    getIdToken.mockReturnValue(null);
    getIdTokenClaims.mockReturnValue(null);
    render(
      <InternalAccessGate><p>Secret panel</p></InternalAccessGate>,
      { preloadedState: authState("platform_admin") },
    );
    expect(screen.queryByText("Secret panel")).not.toBeInTheDocument();
  });

  it("renders only after the server confirms an internal role", async () => {
    getIdToken.mockReturnValue("token");
    getIdTokenClaims.mockReturnValue({ sub: "s1", email: "editor@fas.africa" });
    fetchMyEditorAccess.mockResolvedValue({
      userId: "u1",
      roles: ["EDITOR_COUNTRY"],
      scopes: [],
    });
    render(
      <InternalAccessGate><p>Secret panel</p></InternalAccessGate>,
      { preloadedState: authState("editor_country") },
    );
    expect(await screen.findByText("Secret panel")).toBeInTheDocument();
  });

  it("blocks a spoofed localStorage admin when the server says PUBLIC", async () => {
    getIdToken.mockReturnValue("token");
    getIdTokenClaims.mockReturnValue({ sub: "s2", email: "public@fas.africa" });
    fetchMyEditorAccess.mockResolvedValue({ userId: "u2", roles: ["PUBLIC"], scopes: [] });
    render(
      <InternalAccessGate><p>Secret panel</p></InternalAccessGate>,
      { preloadedState: authState("platform_admin") },
    );
    await waitFor(() => expect(fetchMyEditorAccess).toHaveBeenCalled());
    expect(screen.queryByText("Secret panel")).not.toBeInTheDocument();
  });

  it("blocks the panel when the authoritative access query fails", async () => {
    getIdToken.mockReturnValue("token");
    getIdTokenClaims.mockReturnValue({ sub: "s3", email: "admin@fas.africa" });
    fetchMyEditorAccess.mockRejectedValue(new Error("Redis unavailable"));
    render(
      <InternalAccessGate><p>Secret panel</p></InternalAccessGate>,
      { preloadedState: authState("platform_admin") },
    );
    await waitFor(() => expect(fetchMyEditorAccess).toHaveBeenCalled());
    await waitFor(() => {
      expect(screen.queryByText("Loading…")).not.toBeInTheDocument();
    });
    expect(screen.queryByText("Secret panel")).not.toBeInTheDocument();
  });
});