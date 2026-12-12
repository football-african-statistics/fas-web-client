import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("../../../lib/graphqlClient", () => ({ graphqlRequest: vi.fn() }));

import { graphqlRequest } from "../../../lib/graphqlClient";
import {
  fetchFeaturedCountries,
  createFeaturedCountry,
  updateFeaturedCountry,
  deleteFeaturedCountry,
} from "./featuredCountriesApi";

const META = { total: 0, page: 1, limit: 50, totalPages: 0, hasNextPage: false, hasPreviousPage: false };

describe("featuredCountriesApi", () => {
  beforeEach(() => graphqlRequest.mockReset());

  it("fetches the public featured countries list", async () => {
    graphqlRequest.mockResolvedValue({ featuredCountries: { items: [], meta: META } });

    await fetchFeaturedCountries({ page: 1, limit: 50, activeOnly: true });

    expect(graphqlRequest).toHaveBeenCalledWith(
      expect.stringContaining("query FeaturedCountries"),
      { page: 1, limit: 50, activeOnly: true },
      {},
    );
  });

  it("creates a featured country with authentication", async () => {
    const input = {
      countryId: "11111111-1111-4111-8111-111111111111",
      featuredReason: "Football powerhouse",
      displayOrder: 1,
      isActive: true,
    };
    graphqlRequest.mockResolvedValue({ featuredCountryCreate: { id: "fc-1", ...input } });

    await createFeaturedCountry(input);

    expect(graphqlRequest).toHaveBeenCalledWith(
      expect.stringContaining("mutation FeaturedCountryCreate"),
      { input },
      { auth: true },
    );
  });

  it("updates and deletes by id", async () => {
    graphqlRequest.mockResolvedValue({ featuredCountryUpdate: { id: "fc-1" }, featuredCountryDelete: true });

    await updateFeaturedCountry({ id: "fc-1", isActive: false, displayOrder: 3 });
    await deleteFeaturedCountry("fc-1");

    expect(graphqlRequest).toHaveBeenCalledWith(
      expect.stringContaining("mutation FeaturedCountryUpdate"),
      { input: { id: "fc-1", isActive: false, displayOrder: 3 } },
      { auth: true },
    );
    expect(graphqlRequest).toHaveBeenCalledWith(
      expect.stringContaining("mutation FeaturedCountryDelete"),
      { id: "fc-1" },
      { auth: true },
    );
  });
});