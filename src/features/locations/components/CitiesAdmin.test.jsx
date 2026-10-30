import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, userEvent, waitFor } from "../../../test/test-utils";
import { authState } from "../../auth/config/authState";

// El panel exige permiso platform:configure para mostrar "Add city"/editar,
// así que renderizamos autenticados como platform_admin.
const asAdmin = { preloadedState: authState("platform_admin") };

// Mock the network layer so the admin panel renders real data deterministically.
vi.mock("../../../lib/graphqlClient", async (orig) => ({
  ...(await orig()),
  graphqlRequest: vi.fn(),
}));
import { graphqlRequest } from "../../../lib/graphqlClient";
import CitiesAdmin from "./CitiesAdmin";

const CITY = {
  id: "c1",
  name: "Douala",
  slug: "douala",
  createdAt: "2026-07-14T00:00:00Z",
  country: { id: "co1", name: "Cameroon", isoCode: "CM" },
};
const COUNTRY = { id: "co1", name: "Cameroon", isoCode: "CM" };
const meta = { total: 1, page: 1, limit: 15, totalPages: 1, hasNextPage: false, hasPreviousPage: false };

// Route each GraphQL document to a canned response by matching the operation name.
const routeByQuery = (query) => {
  if (query.includes("query Cities")) return { cities: { items: [CITY], meta } };
  if (query.includes("query Countries")) return { countries: { items: [COUNTRY], meta } };
  if (query.includes("CityCreate")) return { cityCreate: { ...CITY, id: "c2", name: "Yaoundé" } };
  return {};
};

describe("CitiesAdmin", () => {
  beforeEach(() => {
    graphqlRequest.mockReset();
    graphqlRequest.mockImplementation((query) => Promise.resolve(routeByQuery(query)));
  });

  it("renders the cities loaded from the API with their country", async () => {
    render(<CitiesAdmin />, asAdmin);
    expect(await screen.findByText("Douala")).toBeInTheDocument();
    // "Cameroon" appears both as a table cell and a <select> option; assert the cell.
    expect(screen.getByRole("cell", { name: "Cameroon" })).toBeInTheDocument();
  });

  it("submits a create with { name, countryId } through the mutation", async () => {
    render(<CitiesAdmin />, asAdmin);
    await screen.findByText("Douala"); // wait for lists to load
    // El formulario vive en una vista aparte: abrirlo con el botón de cabecera.
    await userEvent.click(screen.getByRole("button", { name: "Add city" }));
    await userEvent.type(screen.getByPlaceholderText("e.g. Douala"), "Yaoundé");
    await userEvent.selectOptions(screen.getByRole("combobox"), "co1");
    // El botón de envío dentro del formulario (último con ese nombre).
    const addButtons = screen.getAllByRole("button", { name: "Add city" });
    await userEvent.click(addButtons[addButtons.length - 1]);

    await waitFor(() => {
      const createCall = graphqlRequest.mock.calls.find((c) => c[0].includes("CityCreate"));
      expect(createCall).toBeTruthy();
      expect(createCall[1].input).toEqual({ name: "Yaoundé", countryId: "co1" });
      // create mutations must be authenticated
      expect(createCall[2]?.auth).toBe(true);
    });
  });

  it("surfaces a mutation error (e.g. Unauthorized) in the panel", async () => {
    render(<CitiesAdmin />, asAdmin);
    await screen.findByText("Douala");
    graphqlRequest.mockImplementation((query) => {
      if (query.includes("CityCreate")) return Promise.reject(new Error("Unauthorized"));
      return Promise.resolve(routeByQuery(query));
    });
    // Abrir la vista del formulario antes de rellenarlo.
    await userEvent.click(screen.getByRole("button", { name: "Add city" }));
    await userEvent.type(screen.getByPlaceholderText("e.g. Douala"), "Yaoundé");
    await userEvent.selectOptions(screen.getByRole("combobox"), "co1");
    const addButtons = screen.getAllByRole("button", { name: "Add city" });
    await userEvent.click(addButtons[addButtons.length - 1]);
    expect(await screen.findByRole("alert")).toHaveTextContent("Unauthorized");
  });
});
