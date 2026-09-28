import { describe, it, expect, vi, beforeEach } from "vitest";
import { Routes, Route } from "react-router-dom";
import { render, screen, userEvent } from "../../../test/test-utils";
import RegisterPage from "./RegisterPage";

vi.mock("../../../lib/graphqlClient", async (orig) => ({
  ...(await orig()),
  graphqlRequest: vi.fn(),
}));
import { graphqlRequest } from "../../../lib/graphqlClient";

// La comprobación de email existente se aísla del resto de requests secuenciales.
vi.mock("../api/authApi", async (orig) => ({
  ...(await orig()),
  userExistsByEmail: vi.fn(),
}));
import { userExistsByEmail } from "../api/authApi";

// RegisterPage redirects to /login on success, so render it inside a tiny route
// tree with a login marker we can assert against.
const renderFlow = () =>
  render(
    <Routes>
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/login" element={<div>LOGIN SCREEN</div>} />
    </Routes>,
    { route: "/register" },
  );

const submitSignUp = async () => {
  await userEvent.type(screen.getByPlaceholderText("you@fas.africa"), "new@fas.africa");
  await userEvent.type(screen.getByPlaceholderText("••••••••"), "Secret123");
  await userEvent.selectOptions(screen.getByRole("combobox", { name: "Account type" }), "agent");
  await userEvent.click(screen.getByRole("button", { name: "Sign up" }));
};

describe("RegisterPage", () => {
  beforeEach(() => {
    graphqlRequest.mockReset();
    userExistsByEmail.mockReset();
    userExistsByEmail.mockResolvedValue(false);
    localStorage.clear();
  });

  it("blocks sign-up when the email already has an account", async () => {
    userExistsByEmail.mockResolvedValue(true);
    renderFlow();
    await submitSignUp();
    expect(await screen.findByText("An account with this email already exists.")).toBeInTheDocument();
    expect(userExistsByEmail).toHaveBeenCalledWith("new@fas.africa");
    expect(graphqlRequest).not.toHaveBeenCalled();
  });

  it("renders the registration form", () => {
    renderFlow();
    expect(screen.getByText(/Create your/)).toBeInTheDocument();
    expect(screen.getByPlaceholderText("you@fas.africa")).toBeInTheDocument();
    expect(screen.getByRole("combobox", { name: "Account type" })).toBeInTheDocument();
  });

  it("moves to the confirmation code step after sign-up", async () => {
    graphqlRequest.mockResolvedValueOnce({ signUp: { userSub: "u1", confirmed: false } });
    renderFlow();
    await submitSignUp();
    expect(await screen.findByPlaceholderText("000000")).toBeInTheDocument();
    expect(screen.getByText("new@fas.africa")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Confirm account" })).toBeInTheDocument();
  });

  it("confirms the code and redirects to the login page", async () => {
    graphqlRequest
      .mockResolvedValueOnce({ signUp: { userSub: "u1", confirmed: false } })
      .mockResolvedValueOnce({ signUpConfirm: { confirmed: true } });
    renderFlow();
    await submitSignUp();
    await userEvent.type(await screen.findByPlaceholderText("000000"), "123456");
    await userEvent.click(screen.getByRole("button", { name: "Confirm account" }));
    expect(await screen.findByText("LOGIN SCREEN")).toBeInTheDocument();
  });

  it("shows an error message when the code is invalid", async () => {
    graphqlRequest
      .mockResolvedValueOnce({ signUp: { userSub: "u1", confirmed: false } })
      .mockRejectedValueOnce(new Error("Invalid verification code provided"));
    renderFlow();
    await submitSignUp();
    await userEvent.type(await screen.findByPlaceholderText("000000"), "000000");
    await userEvent.click(screen.getByRole("button", { name: "Confirm account" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(/Invalid verification code/);
    // Stays on the confirmation step, not redirected.
    expect(screen.queryByText("LOGIN SCREEN")).not.toBeInTheDocument();
  });

  it("shows the server error when sign-up fails", async () => {
    graphqlRequest.mockRejectedValueOnce(new Error("User already exists"));
    renderFlow();
    await submitSignUp();
    expect(await screen.findByRole("alert")).toHaveTextContent(/already exists/);
  });

  it("links back to the login page", () => {
    renderFlow();
    expect(screen.getByRole("link", { name: "Sign In" })).toHaveAttribute("href", "/login");
  });
});
