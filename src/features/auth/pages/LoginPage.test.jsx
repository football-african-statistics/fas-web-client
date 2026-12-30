import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, userEvent, waitFor } from "../../../test/test-utils";
import LoginPage from "./LoginPage";

// The main form talks to the real backend via graphqlRequest; mock the network
// layer so the page test stays deterministic and offline. The demo chips use
// the mock directory and don't hit the network.
vi.mock("../../../lib/graphqlClient", async (orig) => ({
  ...(await orig()),
  graphqlRequest: vi.fn(),
}));
import { graphqlRequest } from "../../../lib/graphqlClient";

describe("LoginPage", () => {
  beforeEach(() => {
    graphqlRequest.mockReset();
    localStorage.clear();
  });

  it("renders the sign-in form and demo shortcuts", () => {
    render(<LoginPage />);
    expect(screen.getByText(/Sign in to your/)).toBeInTheDocument();
    expect(screen.getByPlaceholderText("you@fas.africa")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /player/ })).toBeInTheDocument();
  });

  it("sends the sign-up link to the membership plans", () => {
    render(<LoginPage />);
    expect(screen.getByRole("link", { name: /Sign up/i })).toHaveAttribute("href", "/membership");
  });

  it("does not expose an admin demo shortcut", () => {
    render(<LoginPage />);
    expect(screen.queryByRole("button", { name: /platform_admin/ })).not.toBeInTheDocument();
  });

  it("logs in instantly via a demo shortcut (mock directory)", async () => {
    const { store } = render(<LoginPage />);
    await userEvent.click(screen.getByRole("button", { name: /coach/ }));
    await waitFor(() => expect(store.getState().auth.user?.role).toBe("coach"));
  });

  it("shows the server error when real sign-in fails", async () => {
    graphqlRequest.mockRejectedValueOnce(new Error("Incorrect username or password."));
    render(<LoginPage />);
    await userEvent.type(screen.getByPlaceholderText("you@fas.africa"), "ghost@fas.africa");
    await userEvent.type(screen.getByPlaceholderText("••••••"), "wrong");
    await userEvent.click(screen.getByRole("button", { name: "Sign In" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(/Incorrect/);
  });

  it("switches to the MFA step when the account requires a code", async () => {
    graphqlRequest.mockResolvedValueOnce({ signIn: { mfaRequired: true, session: "sess-123" } });
    render(<LoginPage />);
    await userEvent.type(screen.getByPlaceholderText("you@fas.africa"), "mfa@fas.africa");
    await userEvent.type(screen.getByPlaceholderText("••••••"), "Test1234!");
    await userEvent.click(screen.getByRole("button", { name: "Sign In" }));
    expect(await screen.findByPlaceholderText("000000")).toBeInTheDocument();
    expect(screen.getByText("mfa@fas.africa")).toBeInTheDocument();
  });
});
