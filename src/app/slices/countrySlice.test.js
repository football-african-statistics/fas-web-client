import { describe, it, expect } from "vitest";
import countryReducer, {
  setSelectedCountry,
  setCountries,
  setSearchTerm,
} from "./countrySlice";

const initialState = {
  selectedCountry: null,
  countries: [],
  searchTerm: "",
};

describe("countrySlice", () => {
  it("returns the initial state for an unknown action", () => {
    expect(countryReducer(undefined, { type: "@@INIT" })).toEqual(initialState);
  });

  it("sets the selected country", () => {
    const country = { id: "nigeria", name: "Nigeria" };
    const next = countryReducer(initialState, setSelectedCountry(country));
    expect(next.selectedCountry).toEqual(country);
  });

  it("clears the selected country when payload is null", () => {
    const populated = { ...initialState, selectedCountry: { id: "egypt" } };
    const next = countryReducer(populated, setSelectedCountry(null));
    expect(next.selectedCountry).toBeNull();
  });

  it("replaces the list of countries", () => {
    const countries = [{ id: "ghana" }, { id: "mali" }];
    const next = countryReducer(initialState, setCountries(countries));
    expect(next.countries).toEqual(countries);
  });

  it("updates the search term", () => {
    const next = countryReducer(initialState, setSearchTerm("sene"));
    expect(next.searchTerm).toBe("sene");
  });

  it("does not mutate the previous state (immutability)", () => {
    const before = { ...initialState };
    countryReducer(before, setSearchTerm("egypt"));
    expect(before.searchTerm).toBe("");
  });
});
