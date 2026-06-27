import { describe, it, expect } from "vitest";
import { render, screen, userEvent } from "../../../test/test-utils";
import FeaturedCountries from "./FeaturedCountries";

describe("FeaturedCountries", () => {
  it("renders the section heading", () => {
    render(<FeaturedCountries />);
    expect(screen.getByText("Featured Countries")).toBeInTheDocument();
  });

  it("renders the featured country names", () => {
    render(<FeaturedCountries />);
    expect(screen.getByText(/Cameroon/)).toBeInTheDocument();
    expect(screen.getByText(/Nigeria/)).toBeInTheDocument();
    expect(screen.getByText(/South Africa/)).toBeInTheDocument();
  });

  it("selects a country in the store when its card is clicked", async () => {
    const { store } = render(<FeaturedCountries />);
    await userEvent.click(screen.getByRole("button", { name: /Nigeria/ }));

    const selected = store.getState().country.selectedCountry;
    expect(selected).toMatchObject({ id: "nigeria", name: "Nigeria" });
  });
});
