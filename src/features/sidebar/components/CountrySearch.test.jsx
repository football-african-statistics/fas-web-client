import { describe, it, expect } from "vitest";
import { Routes, Route } from "react-router-dom";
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

  it("lists all countries when focused and empty", async () => {
    render(<CountrySearch />);
    await userEvent.click(screen.getByPlaceholderText("Search country..."));
    expect(screen.getAllByRole("option")).toHaveLength(54);
    expect(screen.getByRole("option", { name: /Cameroon/ })).toBeInTheDocument();
  });

  it("filters by localized name and opens the chosen country", async () => {
    const { store } = render(
      <Routes>
        <Route path="/" element={<CountrySearch />} />
        <Route path="/country/:slug" element={<div>Country page</div>} />
      </Routes>,
    );
    await userEvent.type(screen.getByPlaceholderText("Search country..."), "camer");
    const option = await screen.findByRole("option", { name: /Cameroon/ });
    await userEvent.click(option);
    expect(store.getState().country.selectedCountry?.slug).toBe("cameroon");
    expect(await screen.findByText("Country page")).toBeInTheDocument();
  });

  it("ignores accents in the search", async () => {
    render(<CountrySearch />);
    await userEvent.type(screen.getByPlaceholderText("Search country..."), "cote");
    expect(await screen.findByRole("option", { name: /Côte d.Ivoire|Ivory Coast/i })).toBeInTheDocument();
  });
});
