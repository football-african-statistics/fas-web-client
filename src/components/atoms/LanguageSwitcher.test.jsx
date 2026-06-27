import { describe, it, expect, afterEach } from "vitest";
import { render, screen, userEvent, waitFor } from "../../test/test-utils";
import LanguageSwitcher from "./LanguageSwitcher";
import i18n from "../../i18n/config";

// Restore English after each case so language changes don't leak.
afterEach(() => i18n.changeLanguage("en"));

describe("LanguageSwitcher", () => {
  it("offers every supported language", () => {
    render(<LanguageSwitcher />);
    const select = screen.getByRole("combobox");
    expect(select).toBeInTheDocument();
    expect(screen.getAllByRole("option")).toHaveLength(5);
    expect(screen.getByRole("option", { name: /Español/ })).toBeInTheDocument();
    expect(screen.getByRole("option", { name: /العربية/ })).toBeInTheDocument();
  });

  it("changes the active language", async () => {
    render(<LanguageSwitcher />);
    await userEvent.selectOptions(screen.getByRole("combobox"), "es");
    await waitFor(() => expect(i18n.language).toBe("es"));
  });

  it("switches the document direction to RTL for Arabic", async () => {
    render(<LanguageSwitcher />);
    await userEvent.selectOptions(screen.getByRole("combobox"), "ar");
    await waitFor(() => expect(document.documentElement.dir).toBe("rtl"));
  });
});
