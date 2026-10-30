import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, userEvent, waitFor } from "../../../test/test-utils";

vi.mock("../../../lib/graphqlClient", async (orig) => ({
  ...(await orig()),
  graphqlRequest: vi.fn(),
}));
import { graphqlRequest } from "../../../lib/graphqlClient";
import AssociationsAdmin from "./AssociationsAdmin";

const CONF = { id: "cf1", name: "CAF", acronym: "CAF", createdAt: "2026-07-14T00:00:00Z" };
const ASSOC = {
  id: "a1",
  name: "West African Football Union",
  code: "WAFU",
  slug: "wafu",
  createdAt: "2026-07-14T00:00:00Z",
  confederation: { id: "cf1", name: "CAF", acronym: "CAF" },
};
const meta = { total: 1, page: 1, limit: 15, totalPages: 1, hasNextPage: false, hasPreviousPage: false };

// The Edit/Remove actions are permission-gated (<Can permission="platform:configure">),
// so a signed-in platform_admin is required for them to render.
const ADMIN_STATE = {
  auth: { user: { id: "u-admin", name: "Admin", email: "admin@fas.africa", role: "platform_admin" }, status: "idle", error: null },
};

const routeByQuery = (query) => {
  if (query.includes("query Associations")) return { associations: { items: [ASSOC], meta } };
  if (query.includes("query Confederations")) return { confederations: { items: [CONF], meta } };
  if (query.includes("AssociationCreate")) return { associationCreate: { ...ASSOC, id: "a2" } };
  if (query.includes("AssociationUpdate")) return { associationUpdate: { ...ASSOC, name: "Edited" } };
  return {};
};

describe("AssociationsAdmin", () => {
  beforeEach(() => {
    graphqlRequest.mockReset();
    graphqlRequest.mockImplementation((query) => Promise.resolve(routeByQuery(query)));
  });

  it("renders associations with their confederation", async () => {
    render(<AssociationsAdmin />);
    expect(await screen.findByText("West African Football Union")).toBeInTheDocument();
    expect(screen.getByRole("cell", { name: "CAF" })).toBeInTheDocument();
  });

  it("creates an association with { name, code, confederationId } (authenticated)", async () => {
    render(<AssociationsAdmin />, { preloadedState: ADMIN_STATE });
    await screen.findByText("West African Football Union");
    // El formulario vive en una vista aparte: abrirlo con el botón de cabecera.
    await userEvent.click(screen.getByRole("button", { name: "Add association" }));
    await userEvent.type(screen.getByPlaceholderText("e.g. West African Football Union"), "COSAFA");
    await userEvent.type(screen.getByPlaceholderText("e.g. WAFU"), "COS");
    await userEvent.selectOptions(screen.getByRole("combobox"), "cf1");
    const addButtons = screen.getAllByRole("button", { name: "Add association" });
    await userEvent.click(addButtons[addButtons.length - 1]);

    await waitFor(() => {
      const call = graphqlRequest.mock.calls.find((c) => c[0].includes("AssociationCreate"));
      expect(call).toBeTruthy();
      expect(call[1].input).toEqual({ name: "COSAFA", code: "COS", confederationId: "cf1" });
      expect(call[2]?.auth).toBe(true);
    });
  });

  it("prefills the form when editing and sends the id inside the update input", async () => {
    render(<AssociationsAdmin />, { preloadedState: ADMIN_STATE });
    await screen.findByText("West African Football Union");
    await userEvent.click(screen.getByRole("button", { name: "Edit" }));
    // The name field is prefilled with the row value.
    expect(screen.getByDisplayValue("West African Football Union")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Save changes" }));

    await waitFor(() => {
      const call = graphqlRequest.mock.calls.find((c) => c[0].includes("AssociationUpdate"));
      expect(call).toBeTruthy();
      expect(call[1]).toEqual({ input: { id: "a1", name: "West African Football Union", code: "WAFU", confederationId: "cf1" } });
    });
  });
});
