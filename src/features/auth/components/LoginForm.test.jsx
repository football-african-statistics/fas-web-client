import { describe, it, expect, vi } from "vitest";
import { render, screen, userEvent } from "../../../test/test-utils";
import LoginForm from "./LoginForm";

describe("LoginForm", () => {
  it("submits the entered credentials", async () => {
    const onSubmit = vi.fn();
    render(<LoginForm onSubmit={onSubmit} />);
    await userEvent.type(screen.getByPlaceholderText("you@fas.africa"), "player@fas.africa");
    await userEvent.type(screen.getByPlaceholderText("••••••"), "fas");
    await userEvent.click(screen.getByRole("button", { name: "Sign In" }));
    expect(onSubmit).toHaveBeenCalledWith("player@fas.africa", "fas");
  });

  it("blocks submit and shows validation when empty", async () => {
    const onSubmit = vi.fn();
    render(<LoginForm onSubmit={onSubmit} />);
    await userEvent.click(screen.getByRole("button", { name: "Sign In" }));
    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByText("Email is required")).toBeInTheDocument();
  });

  it("shows a server error", () => {
    render(<LoginForm onSubmit={vi.fn()} error="Invalid email or password." />);
    expect(screen.getByRole("alert")).toHaveTextContent("Invalid email or password.");
  });

  it("disables the button while loading", () => {
    render(<LoginForm onSubmit={vi.fn()} loading />);
    expect(screen.getByRole("button", { name: "Signing in…" })).toBeDisabled();
  });
});
