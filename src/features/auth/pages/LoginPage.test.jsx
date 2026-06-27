import { describe, it, expect } from "vitest";
import { render, screen, userEvent } from "../../../test/test-utils";
import LoginPage from "./LoginPage";

describe("LoginPage", () => {
  it("renders the sign-in form and demo shortcuts", () => {
    render(<LoginPage />);
    expect(screen.getByText(/Sign in to your/)).toBeInTheDocument();
    expect(screen.getByPlaceholderText("you@fas.africa")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /player/ })).toBeInTheDocument();
  });

  it("does not expose an admin demo shortcut", () => {
    render(<LoginPage />);
    expect(screen.queryByRole("button", { name: /platform_admin/ })).not.toBeInTheDocument();
  });

  it("prefills the form from a demo shortcut", async () => {
    render(<LoginPage />);
    await userEvent.click(screen.getByRole("button", { name: /coach/ }));
    expect(screen.getByDisplayValue("coach@fas.africa")).toBeInTheDocument();
  });

  it("shows an error for invalid credentials", async () => {
    render(<LoginPage />);
    await userEvent.type(screen.getByPlaceholderText("you@fas.africa"), "ghost@fas.africa");
    await userEvent.type(screen.getByPlaceholderText("••••••"), "wrong");
    await userEvent.click(screen.getByRole("button", { name: "Sign In" }));
    expect(screen.getByRole("alert")).toHaveTextContent(/Invalid/);
  });
});
