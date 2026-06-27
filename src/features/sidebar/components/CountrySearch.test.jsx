import { describe, it, expect } from "vitest";
import { render, screen, userEvent } from "../../../test/test-utils";
import CountrySearch from "./CountrySearch";

describe("CountrySearch", () => {
  it("renders a search input", () => {
    render(<CountrySearch />);
    expect(
      screen.getByPlaceholderText("Search country..."),
    ).toBeInTheDocument();
  });

  it("updates the local value as the user types", async () => {
    render(<CountrySearch />);
    const input = screen.getByPlaceholderText("Search country...");
    await userEvent.type(input, "senegal");
    expect(input).toHaveValue("senegal");
  });

  it("dispatches the typed value to the country.searchTerm state", async () => {
    const { store } = render(<CountrySearch />);
    const input = screen.getByPlaceholderText("Search country...");
    await userEvent.type(input, "egypt");
    expect(store.getState().country.searchTerm).toBe("egypt");
  });
});
