import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, userEvent, waitFor } from "../../../test/test-utils";

vi.mock("../../../lib/graphqlClient", async (orig) => ({
  ...(await orig()),
  graphqlRequest: vi.fn(),
}));
import { graphqlRequest } from "../../../lib/graphqlClient";
import CountriesAdmin from "./CountriesAdmin";

const CONTINENT = { id: "af", name: "Africa", code: "AF", slug: "africa" };
const COUNTRY = {
  id: "ci1",
  name: "Morocco",
  isoCode: "MA",
  flagUrl: "https://flags/ma.svg",
  cafMember: true,
  continent: { id: "af", name: "Africa", code: "AF" },
};
const meta = { total: 1, page: 1, limit: 15, totalPages: 1, hasNextPage: false, hasPreviousPage: false };

const routeByQuery = (query) => {
  if (query.includes("query Countries")) return { countries: { items: [COUNTRY], meta } };
  if (query.includes("query Continents")) return { continents: { items: [CONTINENT], meta } };
  if (query.includes("CountryCreate")) return { countryCreate: { ...COUNTRY, id: "ci2", name: "Egypt" } };
  return {};
};

describe("CountriesAdmin", () => {
  beforeEach(() => {
    graphqlRequest.mockReset();
    graphqlRequest.mockImplementation((query) => Promise.resolve(routeByQuery(query)));
  });

  it("renders countries with their continent", async () => {
    render(<CountriesAdmin />);
    expect(await screen.findByText("Morocco")).toBeInTheDocument();
    expect(screen.getByRole("cell", { name: "Africa" })).toBeInTheDocument();
  });

  it("creates a country converting cafMember to a real boolean", async () => {
    render(<CountriesAdmin />, {
      preloadedState: { auth: { user: { id: "u-admin", name: "Admin", email: "admin@fas.africa", role: "platform_admin" }, status: "idle", error: null } },
    });
    await screen.findByText("Morocco");
    // El formulario vive en una vista aparte: abrirlo con el botón de cabecera.
    await userEvent.click(screen.getByRole("button", { name: "Add country" }));
    await userEvent.type(screen.getByPlaceholderText("e.g. Morocco"), "Egypt");
    await userEvent.type(screen.getByPlaceholderText("e.g. MA"), "EG");
    // Two selects: [0] cafMember (Yes/No), [1] continent.
    const [cafSelect, continentSelect] = screen.getAllByRole("combobox");
    await userEvent.selectOptions(cafSelect, "true");
    await userEvent.selectOptions(continentSelect, "af");
    const addButtons = screen.getAllByRole("button", { name: "Add country" });
    await userEvent.click(addButtons[addButtons.length - 1]);

    await waitFor(() => {
      const call = graphqlRequest.mock.calls.find((c) => c[0].includes("CountryCreate"));
      expect(call).toBeTruthy();
      expect(call[1].input).toEqual({ name: "Egypt", isoCode: "EG", cafMember: true, continentId: "af" });
      expect(call[2]?.auth).toBe(true);
    });
  });
});
