import { describe, it, expect, vi } from "vitest";
import { render, screen, userEvent } from "../../../test/test-utils";
import RegisterForm from "./RegisterForm";

describe("RegisterForm", () => {
  it("submits email, password and the selected userType (role key)", async () => {
    const onSubmit = vi.fn();
    render(<RegisterForm onSubmit={onSubmit} />);
    await userEvent.type(screen.getByPlaceholderText("you@fas.africa"), "new@fas.africa");
    await userEvent.type(screen.getByPlaceholderText("••••••••"), "Secret123");
    await userEvent.selectOptions(screen.getByRole("combobox"), "coach");
    await userEvent.click(screen.getByRole("button", { name: "Sign up" }));
    expect(onSubmit).toHaveBeenCalledWith({
      email: "new@fas.africa",
      password: "Secret123",
      userType: "coach",
    });
  });

  it("requires every field", async () => {
    const onSubmit = vi.fn();
    render(<RegisterForm onSubmit={onSubmit} />);
    await userEvent.click(screen.getByRole("button", { name: "Sign up" }));
    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByText("Email is required")).toBeInTheDocument();
    expect(screen.getByText("Password is required")).toBeInTheDocument();
    expect(screen.getByText("The account type is required")).toBeInTheDocument();
  });

  it("rejects a password shorter than 8 characters", async () => {
    const onSubmit = vi.fn();
    render(<RegisterForm onSubmit={onSubmit} />);
    await userEvent.type(screen.getByPlaceholderText("you@fas.africa"), "new@fas.africa");
    await userEvent.type(screen.getByPlaceholderText("••••••••"), "short");
    await userEvent.selectOptions(screen.getByRole("combobox"), "player");
    await userEvent.click(screen.getByRole("button", { name: "Sign up" }));
    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByText("Password must be at least 8 characters")).toBeInTheDocument();
  });

  it("does not offer the platform admin as an account type", () => {
    render(<RegisterForm onSubmit={vi.fn()} />);
    expect(screen.getByRole("option", { name: "Coach" })).toBeInTheDocument();
    expect(screen.getByRole("option", { name: "Agent" })).toBeInTheDocument();
    expect(screen.queryByRole("option", { name: /admin/i })).not.toBeInTheDocument();
  });
});
