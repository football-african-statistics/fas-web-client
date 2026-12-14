import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, userEvent, waitFor } from "../../../test/test-utils";

vi.mock("../../../lib/graphqlClient", async (orig) => ({
  ...(await orig()),
  graphqlRequest: vi.fn(),
}));
import { graphqlRequest } from "../../../lib/graphqlClient";
import FeaturedCountriesAdmin from "./FeaturedCountriesAdmin";

const COUNTRY = { id: "ng-id", name: "Nigeria", isoCode: "NG", slug: "nigeria" };
const FEATURED = {
  id: "fc-1",
  countryId: "ng-id",
  country: COUNTRY,
  featuredReason: "Super Eagles",
  displayOrder: 1,
  isActive: true,
};
const meta = { total: 1, page: 1, limit: 15, totalPages: 1, hasNextPage: false, hasPreviousPage: false };

const routeByQuery = (query) => {
  if (query.includes("query FeaturedCountries")) return { featuredCountries: { items: [FEATURED], meta } };
  if (query.includes("query Countries")) return { countries: { items: [COUNTRY], meta } };
  if (query.includes("FeaturedCountryCreate")) return { featuredCountryCreate: { ...FEATURED, id: "fc-2" } };
  return {};
};

describe("FeaturedCountriesAdmin", () => {
  beforeEach(() => {
    graphqlRequest.mockReset();
    graphqlRequest.mockImplementation((query) => Promise.resolve(routeByQuery(query)));
  });

  it("lists featured countries and their order", async () => {
    render(<FeaturedCountriesAdmin />);

    expect(await screen.findByText("Nigeria")).toBeInTheDocument();
    expect(screen.getByText("Super Eagles")).toBeInTheDocument();
    expect(screen.getByText("1")).toBeInTheDocument();
  });

  it("creates a featured country with boolean and numeric values", async () => {
    render(<FeaturedCountriesAdmin />, {
      preloadedState: {
        auth: {
          user: { id: "u-admin", name: "Admin", email: "admin@fas.africa", role: "platform_admin" },
          status: "idle",
          error: null,
        },
      },
    });
    await screen.findByText("Nigeria");
    await userEvent.click(screen.getByRole("button", { name: /Feature a country/i }));
    await userEvent.selectOptions(screen.getByRole("combobox", { name: /Country/i }), "ng-id");
    await userEvent.type(screen.getByPlaceholderText("e.g. Football powerhouse"), "Giants");
    await userEvent.type(screen.getByRole("spinbutton"), "2");
    const activeSelect = screen.getAllByRole("combobox").find((el) => el.name !== "countryId");
    await userEvent.selectOptions(activeSelect, "true");
    const addButtons = screen.getAllByRole("button", { name: /Feature a country/i });
    await userEvent.click(addButtons[addButtons.length - 1]);

    await waitFor(() => {
      const call = graphqlRequest.mock.calls.find((c) => c[0].includes("FeaturedCountryCreate"));
      expect(call).toBeTruthy();
      expect(call[1].input).toEqual({
        countryId: "ng-id",
        featuredReason: "Giants",
        displayOrder: 2,
        isActive: true,
      });
      expect(call[2]?.auth).toBe(true);
    });
  });
});