import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, userEvent, waitFor } from "../../../test/test-utils";
import { mockGraphqlByOperation } from "../../../test/graphqlMock";

vi.mock("../../../lib/graphqlClient", async (orig) => ({
  ...(await orig()),
  graphqlRequest: vi.fn(),
}));
import { graphqlRequest } from "../../../lib/graphqlClient";
import AccountPage from "./AccountPage";
import { authState } from "../../auth/config/authState";
import { setTokens, clearTokens } from "../../../lib/authToken";

const API = {
  MyProfileUpdate: { myProfileUpdate: true },
  PasswordChange: { passwordChange: true },
  SetupMfa: { setupMfa: { secretCode: "JBSWY3DPEHPK3PXP" } },
  VerifyMfaSetup: { verifyMfaSetup: { mfaEnabled: true } },
  MfaDisable: { mfaDisable: true },
};

const lastCall = (op) => graphqlRequest.mock.calls.filter((c) => c[0].includes(op)).at(-1);

describe("AccountPage", () => {
  beforeEach(() => {
    graphqlRequest.mockReset();
    mockGraphqlByOperation(graphqlRequest, API);
  });
  afterEach(() => clearTokens());

  it("keeps the demo behaviour without an API session", async () => {
    render(<AccountPage />, { preloadedState: authState("player") });
    expect(screen.getByRole("button", { name: "Update password" })).toBeDisabled();
    await userEvent.click(screen.getByRole("button", { name: "Save changes" }));
    expect(screen.getByRole("status")).toHaveTextContent("Profile saved.");
    expect(graphqlRequest).not.toHaveBeenCalled();
  });

  it("updates profile and password with the access token", async () => {
    setTokens({ idToken: "id", accessToken: "acc" });
    render(<AccountPage />, { preloadedState: authState("player") });

    const phone = screen.getByPlaceholderText("+234…");
    await userEvent.type(phone, "+2348000000");
    await userEvent.click(screen.getByRole("button", { name: "Save changes" }));
    await waitFor(() => expect(lastCall("MyProfileUpdate")[1].input).toMatchObject({ accessToken: "acc", phone: "+2348000000" }));
    expect(await screen.findByRole("status")).toHaveTextContent("Profile saved.");

    const [current, next] = screen.getAllByPlaceholderText("••••••••");
    await userEvent.type(current, "old-pass");
    await userEvent.type(next, "new-pass-123");
    await userEvent.click(screen.getByRole("button", { name: "Update password" }));
    await waitFor(() => expect(lastCall("PasswordChange")[1].input).toEqual({ accessToken: "acc", previousPassword: "old-pass", newPassword: "new-pass-123" }));
    expect(await screen.findByRole("status")).toHaveTextContent("Password updated.");
    expect(current).toHaveValue("");
  });

  it("enables MFA with the authenticator code and can disable it", async () => {
    setTokens({ idToken: "id", accessToken: "acc" });
    vi.spyOn(window, "confirm").mockReturnValue(true);
    render(<AccountPage />, { preloadedState: authState("player") });

    await userEvent.click(screen.getByRole("button", { name: "Enable" }));
    expect(await screen.findByText("JBSWY3DPEHPK3PXP")).toBeInTheDocument();
    await userEvent.type(screen.getByPlaceholderText("123456"), "654321");
    await userEvent.click(screen.getByRole("button", { name: "Verify" }));
    await waitFor(() => expect(lastCall("VerifyMfaSetup")[1].input).toEqual({ accessToken: "acc", code: "654321" }));
    expect(await screen.findByRole("button", { name: "Enabled" })).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Disable" }));
    await waitFor(() => expect(lastCall("MfaDisable")[1].input).toEqual({ accessToken: "acc" }));
    expect(await screen.findByRole("button", { name: "Enable" })).toBeInTheDocument();
  });

  it("shows API errors in the section that triggered them", async () => {
    setTokens({ idToken: "id", accessToken: "acc" });
    mockGraphqlByOperation(graphqlRequest, {
      PasswordChange: () => { throw new Error("Incorrect username or password."); },
    });
    render(<AccountPage />, { preloadedState: authState("player") });
    const [current, next] = screen.getAllByPlaceholderText("••••••••");
    await userEvent.type(current, "x");
    await userEvent.type(next, "y");
    await userEvent.click(screen.getByRole("button", { name: "Update password" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Incorrect username or password.");
  });
});
