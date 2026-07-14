import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, userEvent, waitFor } from "../../../test/test-utils";
import { useResetPassword } from "./useResetPassword";

vi.mock("../../../lib/graphqlClient", async (orig) => ({
  ...(await orig()),
  graphqlRequest: vi.fn(),
}));
import { graphqlRequest } from "../../../lib/graphqlClient";

const Probe = () => {
  const { requestCode, confirmReset, awaitingCode, done, error } = useResetPassword();
  return (
    <div>
      <span data-testid="await">{String(awaitingCode)}</span>
      <span data-testid="done">{String(done)}</span>
      <span data-testid="error">{error || "-"}</span>
      <button onClick={() => requestCode(" user@fas.africa ")}>req</button>
      <button onClick={() => confirmReset({ code: "123456", newPassword: "NewPass123" })}>conf</button>
    </div>
  );
};

describe("useResetPassword", () => {
  beforeEach(() => {
    graphqlRequest.mockReset();
  });

  it("requests the code with a trimmed email and enters the code step", async () => {
    graphqlRequest.mockResolvedValueOnce({ forgotPassword: { confirmed: false } });
    render(<Probe />);
    await userEvent.click(screen.getByRole("button", { name: "req" }));
    await waitFor(() => expect(screen.getByTestId("await")).toHaveTextContent("true"));
    const [, vars] = graphqlRequest.mock.calls[0];
    expect(vars.input).toEqual({ email: "user@fas.africa" });
  });

  it("confirms the reset with email, code and new password, then marks done", async () => {
    graphqlRequest
      .mockResolvedValueOnce({ forgotPassword: { confirmed: false } })
      .mockResolvedValueOnce({ forgotPasswordConfirm: { confirmed: true } });
    render(<Probe />);
    await userEvent.click(screen.getByRole("button", { name: "req" }));
    await waitFor(() => expect(screen.getByTestId("await")).toHaveTextContent("true"));
    await userEvent.click(screen.getByRole("button", { name: "conf" }));
    await waitFor(() => expect(screen.getByTestId("done")).toHaveTextContent("true"));
    const [, vars] = graphqlRequest.mock.calls[1];
    expect(vars.input).toEqual({ email: "user@fas.africa", code: "123456", newPassword: "NewPass123" });
  });

  it("surfaces the confirm error and does not mark done", async () => {
    graphqlRequest
      .mockResolvedValueOnce({ forgotPassword: { confirmed: false } })
      .mockRejectedValueOnce(new Error("Invalid verification code provided"));
    render(<Probe />);
    await userEvent.click(screen.getByRole("button", { name: "req" }));
    await waitFor(() => expect(screen.getByTestId("await")).toHaveTextContent("true"));
    await userEvent.click(screen.getByRole("button", { name: "conf" }));
    await waitFor(() => expect(screen.getByTestId("error")).toHaveTextContent(/Invalid verification code/));
    expect(screen.getByTestId("done")).toHaveTextContent("false");
  });

  it("surfaces the request error and stays on the first step", async () => {
    graphqlRequest.mockRejectedValueOnce(new Error("User not found"));
    render(<Probe />);
    await userEvent.click(screen.getByRole("button", { name: "req" }));
    await waitFor(() => expect(screen.getByTestId("error")).toHaveTextContent(/not found/));
    expect(screen.getByTestId("await")).toHaveTextContent("false");
  });
});
