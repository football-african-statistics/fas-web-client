import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, userEvent, waitFor } from "../../../test/test-utils";
import { useRegister } from "./useRegister";

vi.mock("../../../lib/graphqlClient", async (orig) => ({
  ...(await orig()),
  graphqlRequest: vi.fn(),
}));
import { graphqlRequest } from "../../../lib/graphqlClient";

const Probe = () => {
  const { register, confirm, awaitingCode, confirmed, error } = useRegister();
  return (
    <div>
      <span data-testid="await">{String(awaitingCode)}</span>
      <span data-testid="confirmed">{String(confirmed)}</span>
      <span data-testid="error">{error || "-"}</span>
      <button onClick={() => register({ email: " new@fas.africa ", password: "Secret123", userType: "coach" })}>reg</button>
      <button onClick={() => confirm("123456")}>conf</button>
    </div>
  );
};

describe("useRegister", () => {
  beforeEach(() => {
    graphqlRequest.mockReset();
  });

  it("sends the userType UPPERCASE (and no admin role), trims the email, and enters the code step", async () => {
    graphqlRequest.mockResolvedValueOnce({ signUp: { userSub: "u1", confirmed: false } });
    render(<Probe />);
    await userEvent.click(screen.getByRole("button", { name: "reg" }));
    await waitFor(() => expect(screen.getByTestId("await")).toHaveTextContent("true"));
    const [, vars] = graphqlRequest.mock.calls[0];
    expect(vars.input).toEqual({
      email: "new@fas.africa",
      password: "Secret123",
      userType: "COACH",
    });
    expect(vars.input).not.toHaveProperty("role");
  });

  it("confirms the code with the pending email and marks confirmed", async () => {
    graphqlRequest
      .mockResolvedValueOnce({ signUp: { userSub: "u1", confirmed: false } })
      .mockResolvedValueOnce({ signUpConfirm: { confirmed: true } });
    render(<Probe />);
    await userEvent.click(screen.getByRole("button", { name: "reg" }));
    await waitFor(() => expect(screen.getByTestId("await")).toHaveTextContent("true"));
    await userEvent.click(screen.getByRole("button", { name: "conf" }));
    await waitFor(() => expect(screen.getByTestId("confirmed")).toHaveTextContent("true"));
    const [, vars] = graphqlRequest.mock.calls[1];
    expect(vars.input).toEqual({ email: "new@fas.africa", code: "123456" });
  });

  it("surfaces the confirm error and does not mark confirmed", async () => {
    graphqlRequest
      .mockResolvedValueOnce({ signUp: { userSub: "u1", confirmed: false } })
      .mockRejectedValueOnce(new Error("Invalid verification code provided"));
    render(<Probe />);
    await userEvent.click(screen.getByRole("button", { name: "reg" }));
    await waitFor(() => expect(screen.getByTestId("await")).toHaveTextContent("true"));
    await userEvent.click(screen.getByRole("button", { name: "conf" }));
    await waitFor(() => expect(screen.getByTestId("error")).toHaveTextContent(/Invalid verification code/));
    expect(screen.getByTestId("confirmed")).toHaveTextContent("false");
  });

  it("surfaces the sign-up error and stays on the first step", async () => {
    graphqlRequest.mockRejectedValueOnce(new Error("User already exists"));
    render(<Probe />);
    await userEvent.click(screen.getByRole("button", { name: "reg" }));
    await waitFor(() => expect(screen.getByTestId("error")).toHaveTextContent(/already exists/));
    expect(screen.getByTestId("await")).toHaveTextContent("false");
  });
});
