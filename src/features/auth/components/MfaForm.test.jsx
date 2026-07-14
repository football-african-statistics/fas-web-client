import { describe, it, expect, vi } from "vitest";
import { render, screen, userEvent } from "../../../test/test-utils";
import MfaForm from "./MfaForm";

describe("MfaForm", () => {
  it("submits the entered code (trimmed)", async () => {
    const onSubmit = vi.fn();
    render(<MfaForm onSubmit={onSubmit} onCancel={vi.fn()} email="a@fas.africa" />);
    await userEvent.type(screen.getByPlaceholderText("000000"), "123456");
    await userEvent.click(screen.getByRole("button", { name: "Verify" }));
    expect(onSubmit).toHaveBeenCalledWith("123456");
  });

  it("rejects a non 6-digit code", async () => {
    const onSubmit = vi.fn();
    render(<MfaForm onSubmit={onSubmit} onCancel={vi.fn()} email="a@fas.africa" />);
    await userEvent.type(screen.getByPlaceholderText("000000"), "12");
    await userEvent.click(screen.getByRole("button", { name: "Verify" }));
    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByText("Enter the 6-digit code")).toBeInTheDocument();
  });

  it("shows the account being verified and calls onCancel", async () => {
    const onCancel = vi.fn();
    render(<MfaForm onSubmit={vi.fn()} onCancel={onCancel} email="rohan@fas.africa" />);
    expect(screen.getByText("rohan@fas.africa")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: /Use a different account/ }));
    expect(onCancel).toHaveBeenCalled();
  });

  it("shows a server error and disables while loading", () => {
    render(<MfaForm onSubmit={vi.fn()} onCancel={vi.fn()} error="Invalid code" loading />);
    expect(screen.getByRole("alert")).toHaveTextContent("Invalid code");
    expect(screen.getByRole("button", { name: "Verifying…" })).toBeDisabled();
  });
});
