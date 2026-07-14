import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, userEvent, waitFor } from "../../../test/test-utils";
import { useRealLogin } from "./useRealLogin";

vi.mock("../../../lib/graphqlClient", async (orig) => ({
  ...(await orig()),
  graphqlRequest: vi.fn(),
}));
import { graphqlRequest } from "../../../lib/graphqlClient";

// Minimal fake JWT: header.payload.signature with base64url-encoded claims.
const b64url = (obj) =>
  btoa(JSON.stringify(obj)).replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
const fakeIdToken = (claims) => `h.${b64url(claims)}.s`;

const Probe = () => {
  const { signIn, mfaRequired, error } = useRealLogin();
  return (
    <div>
      <span data-testid="mfa">{String(mfaRequired)}</span>
      <span data-testid="error">{error || "-"}</span>
      <button onClick={() => signIn("x@fas.africa", "pw")}>go</button>
    </div>
  );
};

describe("useRealLogin", () => {
  beforeEach(() => {
    graphqlRequest.mockReset();
    localStorage.clear();
  });

  it("bridges a completed sign-in into the auth slice as platform_admin", async () => {
    graphqlRequest.mockResolvedValueOnce({
      signIn: {
        mfaRequired: false,
        accessToken: "a",
        idToken: fakeIdToken({ sub: "u1", email: "x@fas.africa", "custom:role": "SUPER_ADMIN" }),
        refreshToken: "r",
      },
    });
    const { store } = render(<Probe />);
    await userEvent.click(screen.getByRole("button", { name: "go" }));
    await waitFor(() => expect(store.getState().auth.user).toBeTruthy());
    const user = store.getState().auth.user;
    expect(user.role).toBe("platform_admin");
    expect(user.backendRole).toBe("SUPER_ADMIN");
    expect(user.email).toBe("x@fas.africa");
  });

  it("enters the MFA step without signing in when a code is required", async () => {
    graphqlRequest.mockResolvedValueOnce({ signIn: { mfaRequired: true, session: "sess" } });
    const { store } = render(<Probe />);
    await userEvent.click(screen.getByRole("button", { name: "go" }));
    await waitFor(() => expect(screen.getByTestId("mfa")).toHaveTextContent("true"));
    expect(store.getState().auth.user).toBeNull();
  });

  it("surfaces the server error and stays signed out", async () => {
    graphqlRequest.mockRejectedValueOnce(new Error("Incorrect username or password."));
    const { store } = render(<Probe />);
    await userEvent.click(screen.getByRole("button", { name: "go" }));
    await waitFor(() => expect(screen.getByTestId("error")).toHaveTextContent(/Incorrect/));
    expect(store.getState().auth.user).toBeNull();
  });
});
