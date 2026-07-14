import { describe, it, expect, vi, beforeEach } from "vitest";
import { Routes, Route } from "react-router-dom";
import { render, screen, userEvent } from "../../../test/test-utils";
import ForgotPasswordPage from "./ForgotPasswordPage";

vi.mock("../../../lib/graphqlClient", async (orig) => ({
  ...(await orig()),
  graphqlRequest: vi.fn(),
}));
import { graphqlRequest } from "../../../lib/graphqlClient";

// The page redirects to /login on success, so render it inside a tiny route
// tree with a login marker we can assert against.
const renderFlow = () =>
  render(
    <Routes>
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/login" element={<div>LOGIN SCREEN</div>} />
    </Routes>,
    { route: "/forgot-password" },
  );

const requestCode = async () => {
  await userEvent.type(screen.getByPlaceholderText("you@fas.africa"), "user@fas.africa");
  await userEvent.click(screen.getByRole("button", { name: "Send code" }));
};

describe("ForgotPasswordPage", () => {
  beforeEach(() => {
    graphqlRequest.mockReset();
    localStorage.clear();
  });

  it("renders the email request form", () => {
    renderFlow();
    expect(screen.getByText(/Reset your/)).toBeInTheDocument();
    expect(screen.getByPlaceholderText("you@fas.africa")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Send code" })).toBeInTheDocument();
  });

  it("moves to the reset step after requesting a code", async () => {
    graphqlRequest.mockResolvedValueOnce({ forgotPassword: { confirmed: false } });
    renderFlow();
    await requestCode();
    expect(await screen.findByPlaceholderText("000000")).toBeInTheDocument();
    expect(screen.getByText("user@fas.africa")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Reset password" })).toBeInTheDocument();
  });

  it("blocks the reset when the two passwords do not match", async () => {
    graphqlRequest.mockResolvedValueOnce({ forgotPassword: { confirmed: false } });
    renderFlow();
    await requestCode();
    await userEvent.type(await screen.findByPlaceholderText("000000"), "123456");
    const [newPass, confirmPass] = screen.getAllByPlaceholderText("••••••••");
    await userEvent.type(newPass, "NewPass123");
    await userEvent.type(confirmPass, "Different99");
    await userEvent.click(screen.getByRole("button", { name: "Reset password" }));
    expect(await screen.findByText("Passwords do not match")).toBeInTheDocument();
    // forgotPasswordConfirm must not be called (only the initial request ran).
    expect(graphqlRequest).toHaveBeenCalledTimes(1);
  });

  it("resets the password and redirects to login", async () => {
    graphqlRequest
      .mockResolvedValueOnce({ forgotPassword: { confirmed: false } })
      .mockResolvedValueOnce({ forgotPasswordConfirm: { confirmed: true } });
    renderFlow();
    await requestCode();
    await userEvent.type(await screen.findByPlaceholderText("000000"), "123456");
    const [newPass, confirmPass] = screen.getAllByPlaceholderText("••••••••");
    await userEvent.type(newPass, "NewPass123");
    await userEvent.type(confirmPass, "NewPass123");
    await userEvent.click(screen.getByRole("button", { name: "Reset password" }));
    expect(await screen.findByText("LOGIN SCREEN")).toBeInTheDocument();
  });

  it("shows an error message when the code is invalid", async () => {
    graphqlRequest
      .mockResolvedValueOnce({ forgotPassword: { confirmed: false } })
      .mockRejectedValueOnce(new Error("Invalid verification code provided"));
    renderFlow();
    await requestCode();
    await userEvent.type(await screen.findByPlaceholderText("000000"), "000000");
    const [newPass, confirmPass] = screen.getAllByPlaceholderText("••••••••");
    await userEvent.type(newPass, "NewPass123");
    await userEvent.type(confirmPass, "NewPass123");
    await userEvent.click(screen.getByRole("button", { name: "Reset password" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(/Invalid verification code/);
    expect(screen.queryByText("LOGIN SCREEN")).not.toBeInTheDocument();
  });

  it("shows the server error when the request fails", async () => {
    graphqlRequest.mockRejectedValueOnce(new Error("User not found"));
    renderFlow();
    await requestCode();
    expect(await screen.findByRole("alert")).toHaveTextContent(/not found/);
  });

  it("links back to the login page", () => {
    renderFlow();
    expect(screen.getByRole("link", { name: /Back to sign in/ })).toHaveAttribute("href", "/login");
  });
});
