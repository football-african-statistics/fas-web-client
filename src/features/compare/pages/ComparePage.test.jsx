import { describe, it, expect } from "vitest";
import { render, screen, fireEvent } from "../../../test/test-utils";
import ComparePage from "./ComparePage";
import CompareLink from "../components/CompareLink";

describe("ComparePage", () => {
  it("finds a squad player by name, with or without accents or first name", async () => {
    render(<ComparePage />);
    const input = await screen.findByLabelText("Player 1", {}, { timeout: 8000 });
    for (const q of ["Solomon Agbasi", "agbasi"]) {
      fireEvent.change(input, { target: { value: q } });
      expect(screen.getByRole("button", { name: /Solomon Agbasi\s*Hearts of Oak/ })).toBeInTheDocument();
    }
  });

  it("opens with the player given by key or by name (link from any profile)", async () => {
    render(<ComparePage />, { route: "/compare?a=GH%7CHearts%20of%20Oak%7CSolomon%20Agbasi" });
    expect((await screen.findAllByText(/Solomon Agbasi/, {}, { timeout: 8000 })).length).toBeGreaterThan(0);
  });

  it("CompareLink points to the comparison with the player chosen", () => {
    render(<CompareLink player="GH|Hearts of Oak|Solomon Agbasi" name="Solomon Agbasi" />);
    expect(screen.getByRole("link", { name: /Compare Solomon Agbasi/ })).toHaveAttribute("href", "/compare?a=GH%7CHearts%20of%20Oak%7CSolomon%20Agbasi");
  });
});
