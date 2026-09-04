import { describe, it, expect, afterEach } from "vitest";
import { render, screen, userEvent, waitFor } from "../../test/test-utils";
import ThemeSwitcher from "./ThemeSwitcher";

afterEach(() => {
  localStorage.removeItem("fas.theme");
  document.documentElement.removeAttribute("data-theme");
});

describe("ThemeSwitcher", () => {
  it("defaults to dark and renders a toggle button", () => {
    render(<ThemeSwitcher />);
    expect(screen.getByRole("button", { name: /light mode/i })).toBeInTheDocument();
  });

  it("switches to light mode and reflects it on <html> and localStorage", async () => {
    render(<ThemeSwitcher />);
    await userEvent.click(screen.getByRole("button", { name: /light mode/i }));

    await waitFor(() => expect(document.documentElement.getAttribute("data-theme")).toBe("light"));
    expect(localStorage.getItem("fas.theme")).toBe("light");
    expect(screen.getByRole("button", { name: /dark mode/i })).toBeInTheDocument();
  });

  it("toggles back to dark on a second click", async () => {
    render(<ThemeSwitcher />);
    const button = screen.getByRole("button");
    await userEvent.click(button);
    await userEvent.click(button);

    await waitFor(() => expect(document.documentElement.getAttribute("data-theme")).toBe("dark"));
    expect(localStorage.getItem("fas.theme")).toBe("dark");
  });
});
