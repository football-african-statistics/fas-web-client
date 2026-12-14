import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, userEvent, waitFor } from "../../../test/test-utils";

vi.mock("../../countries/hooks/useFeaturedCountries", () => ({
  useFeaturedCountries: vi.fn(),
}));

import { useFeaturedCountries } from "../../countries/hooks/useFeaturedCountries";
import FeaturedCountries from "./FeaturedCountries";
import {
  FEATURED_COUNTRIES,
  localFeaturedCountries,
  toFeaturedCountry,
} from "../data/featuredCountries";

const meta = { total: 0, page: 1, limit: 50, totalPages: 0, hasNextPage: false, hasPreviousPage: false };

describe("FeaturedCountries", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useFeaturedCountries.mockReturnValue({ data: { items: [], meta }, isLoading: false });
  });

  it("renders the section heading", () => {
    render(<FeaturedCountries />);
    expect(screen.getByText("Featured Countries")).toBeInTheDocument();
  });

  it("renders the fallback featured country names when the API has no rows", () => {
    render(<FeaturedCountries />);
    expect(screen.getByText(/Cameroon/)).toBeInTheDocument();
    expect(screen.getByText(/Nigeria/)).toBeInTheDocument();
    expect(screen.getByText(/South Africa/)).toBeInTheDocument();
  });

  it("selects a country in the store when its card is clicked", async () => {
    const { store } = render(<FeaturedCountries />);
    await userEvent.click(screen.getByRole("button", { name: /Nigeria/ }));

    const selected = store.getState().country.selectedCountry;
    expect(selected).toMatchObject({ id: "nigeria", slug: "nigeria", iso: "NG", name: "Nigeria" });
  });

  it("uses the API selection and order when available", async () => {
    useFeaturedCountries.mockReturnValue({
      data: {
        items: [
          {
            id: "fc-2",
            countryId: "ng-id",
            displayOrder: 2,
            featuredReason: "Super Eagles",
            country: { id: "ng-id", name: "Nigeria", isoCode: "NG" },
            countryStats: {
              id: "ng-id",
              name: "Nigeria",
              isoCode: "NG",
              slug: "nigeria",
              totalClubs: 20,
              totalPlayers: 540,
              totalDivisions: 4,
            },
          },
          {
            id: "fc-1",
            countryId: "gh-id",
            displayOrder: 1,
            featuredReason: "Black Stars",
            country: { id: "gh-id", name: "Ghana", isoCode: "GH" },
            countryStats: {
              id: "gh-id",
              name: "Ghana",
              isoCode: "GH",
              slug: "ghana",
              totalClubs: 10,
              totalPlayers: 300,
              totalDivisions: 3,
            },
          },
        ],
        meta,
      },
      isLoading: false,
    });

    render(<FeaturedCountries />);

    const names = await screen.findAllByText(/Ghana|Nigeria/);
    expect(names[0]).toHaveTextContent("Ghana");
    expect(screen.getByText("Black Stars")).toBeInTheDocument();
    expect(screen.queryByText(/Cameroon/)).not.toBeInTheDocument();
  });

  it("keeps the original editorial subtitles for the curated countries", () => {
    useFeaturedCountries.mockReturnValue({
      data: {
        items: [
          { iso: "CM", name: "Cameroon", topDivisionClubs: 14 },
          { iso: "NG", name: "Nigeria", topDivisionClubs: 20 },
          { iso: "EG", name: "Egypt", topDivisionClubs: 20 },
          { iso: "SN", name: "Senegal", topDivisionClubs: 16 },
          { iso: "GH", name: "Ghana", topDivisionClubs: 18 },
          { iso: "ZA", name: "South Africa", topDivisionClubs: 16 },
        ].map((stats, index) => ({
          id: `fc-${stats.iso}`,
          countryId: `${stats.iso.toLowerCase()}-id`,
          displayOrder: index + 1,
          featuredReason: null,
          country: { id: `${stats.iso.toLowerCase()}-id`, name: stats.name, isoCode: stats.iso },
          countryStats: {
            id: `${stats.iso.toLowerCase()}-stats`,
            name: stats.name,
            isoCode: stats.iso,
            slug: stats.name.toLowerCase().replaceAll(" ", "-"),
            totalClubs: 99,
            totalPlayers: 999,
            totalDivisions: 9,
            topDivisionClubs: stats.topDivisionClubs,
          },
        })),
        meta,
      },
      isLoading: false,
    });

    render(<FeaturedCountries />);

    expect(screen.getByText("14 clubs · Elite One · 5× AFCON")).toBeInTheDocument();
    expect(screen.getByText("20 clubs · NPFL · 3× AFCON")).toBeInTheDocument();
    expect(screen.getByText("20 clubs · EPL Egypt · 7× AFCON")).toBeInTheDocument();
    expect(screen.getByText("16 clubs · Ligue 1 · AFCON 2021")).toBeInTheDocument();
    expect(screen.getByText("18 clubs · Ghana PL · 4× AFCON")).toBeInTheDocument();
    expect(screen.getByText("16 clubs · PSL · AFCON 1996")).toBeInTheDocument();
  });

  it("keeps the stats line and shows an admin reason as extra text", () => {
    useFeaturedCountries.mockReturnValue({
      data: {
        items: [
          {
            id: "fc-cm",
            countryId: "cm-id",
            displayOrder: 1,
            featuredReason: "Custom reason",
            country: { id: "cm-id", name: "Cameroon", isoCode: "CM" },
            countryStats: {
              id: "cm-stats-id",
              name: "Cameroon",
              isoCode: "CM",
              slug: "cameroon",
              totalClubs: 53,
              totalPlayers: 496,
              totalDivisions: 5,
              topDivisionClubs: 14,
            },
          },
        ],
        meta,
      },
      isLoading: false,
    });

    render(<FeaturedCountries />);

    expect(screen.getByText("14 clubs · Elite One · 5× AFCON")).toBeInTheDocument();
    expect(screen.getByText("Custom reason")).toBeInTheDocument();
  });

  it("renders stats as clubs, league and AFCON for any API country", () => {
    useFeaturedCountries.mockReturnValue({
      data: {
        items: [
          {
            id: "fc-dz",
            countryId: "dz-id",
            displayOrder: 1,
            featuredReason: null,
            country: { id: "dz-id", name: "Algeria", isoCode: "DZ" },
            countryStats: {
              id: "dz-stats-id",
              name: "Algeria",
              isoCode: "DZ",
              slug: "algeria",
              totalClubs: 18,
              totalPlayers: 320,
              totalDivisions: 2,
              topDivisionClubs: 16,
            },
          },
        ],
        meta,
      },
      isLoading: false,
    });

    render(<FeaturedCountries />);

    expect(screen.getByText("16 clubs · Ligue 1 · 2× AFCON")).toBeInTheDocument();
  });

  it("keeps canonical map slugs even if the API slug differs", () => {
    const result = toFeaturedCountry({
      displayOrder: 1,
      country: {
        id: "ng-id",
        name: "Nigeria",
        isoCode: "NG",
        slug: "federal-republic-of-nigeria",
        totalClubs: 20,
        totalPlayers: 540,
        totalDivisions: 4,
      },
    });

    expect(result).toMatchObject({
      id: "nigeria",
      iso: "NG",
      slug: "nigeria",
      name: "Nigeria",
      league: "NPFL",
      clubs: 20,
      players: 540,
      divisions: 4,
    });
  });

  it("falls back to local counters when the read model has none", () => {
    const result = toFeaturedCountry({
      displayOrder: 1,
      country: { id: "ng-id", name: "Nigeria", isoCode: "NG" },
    });

    expect(result).toMatchObject({ clubs: 20, players: 540, divisions: 4 });
  });

  it("supports keyboard selection", async () => {
    const { store } = render(<FeaturedCountries />);
    const card = screen.getByRole("button", { name: /Ghana/ });
    card.focus();
    await userEvent.keyboard("{Enter}");

    await waitFor(() =>
      expect(store.getState().country.selectedCountry).toMatchObject({
        iso: "GH",
        slug: "ghana",
      }),
    );
  });

  it("builds six local fallback countries with canonical identity", () => {
    const local = localFeaturedCountries();

    expect(local).toHaveLength(FEATURED_COUNTRIES.length);
    expect(local.map((c) => c.iso)).toEqual(["CM", "NG", "EG", "SN", "GH", "ZA"]);
    local.forEach((c) => expect(c.slug).toBeTruthy());
  });
});