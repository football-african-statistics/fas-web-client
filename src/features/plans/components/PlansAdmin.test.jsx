import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, userEvent, waitFor, within } from "../../../test/test-utils";
import { mockGraphqlByOperation, list } from "../../../test/graphqlMock";

vi.mock("../../../lib/graphqlClient", async (orig) => ({
  ...(await orig()),
  graphqlRequest: vi.fn(),
}));
import { graphqlRequest } from "../../../lib/graphqlClient";
import PlansAdmin from "./PlansAdmin";
import { authState } from "../../auth/config/authState";

const CATEGORY = { id: "cat1", code: "CLUBS", displayName: "Clubs & Academies", uiSortOrder: 1, isActive: true };
const PLAN = {
  id: "pl1", code: "CLUB_ANNUAL", name: "Clubs", priceAnnual: 500, priceMonthly: 41.67,
  requiresVerification: true, hasContactAccess: true, hasTransferAccess: false, category: CATEGORY,
};

const API = {
  SubscriptionCategories: { subscriptionCategories: list([CATEGORY]) },
  SubscriptionPlans: { subscriptionPlans: list([PLAN]) },
  SubscriptionPlanUpdate: (vars) => ({ subscriptionPlanUpdate: { ...PLAN, ...vars.input } }),
  SubscriptionPlanDelete: { subscriptionPlanDelete: true },
  SubscriptionCategoryUpdate: (vars) => ({ subscriptionCategoryUpdate: { ...CATEGORY, ...vars.input } }),
  SubscriptionCategoryDelete: { subscriptionCategoryDelete: true },
};

const lastCall = (op) => graphqlRequest.mock.calls.filter((c) => c[0].includes(op)).at(-1);

describe("PlansAdmin", () => {
  beforeEach(() => {
    graphqlRequest.mockReset();
    mockGraphqlByOperation(graphqlRequest, API);
    vi.spyOn(window, "confirm").mockReturnValue(true);
  });

  it("edits a plan with its current values prefilled and deletes it", async () => {
    render(<PlansAdmin />, { preloadedState: authState("platform_admin") });
    const plans = (await screen.findByRole("heading", { name: /Plans/ })).closest("section") ?? document.body;
    // "Edit" abre el formulario en una vista aparte (la tabla se oculta).
    const row = (await within(plans).findByRole("cell", { name: "Clubs" })).closest("tr");
    await userEvent.click(within(row).getByRole("button", { name: "Edit" }));
    const price = within(plans).getByPlaceholderText("500");
    await waitFor(() => expect(price).toHaveValue(500));
    await userEvent.clear(price);
    await userEvent.type(price, "600");
    await userEvent.click(within(plans).getByRole("button", { name: "Save changes" }));
    await waitFor(() => expect(lastCall("SubscriptionPlanUpdate")[1].input).toMatchObject({
      id: "pl1", priceAnnual: 600, categoryId: "cat1", requiresVerification: true, hasTransferAccess: false,
    }));

    // Al guardar se vuelve a la lista: re-obtener la fila para borrarla.
    const rowAgain = (await within(plans).findByRole("cell", { name: "Clubs" })).closest("tr");
    await userEvent.click(within(rowAgain).getByRole("button", { name: "Remove" }));
    await waitFor(() => expect(lastCall("SubscriptionPlanDelete")[1]).toEqual({ id: "pl1" }));
  });

  it("edits and deletes a category", async () => {
    render(<PlansAdmin />, { preloadedState: authState("platform_admin") });
    // El panel de categorías va primero; el nombre también sale en la tabla de planes.
    // El panel de categorías va primero; el nombre también sale en la tabla de planes.
    const row = (await screen.findAllByRole("cell", { name: "Clubs & Academies" }))[0].closest("tr");
    await userEvent.click(within(row).getByRole("button", { name: "Edit" }));
    const name = screen.getByPlaceholderText("e.g. Clubs & Academies");
    await waitFor(() => expect(name).toHaveValue("Clubs & Academies"));
    await userEvent.clear(name);
    await userEvent.type(name, "Clubs");
    await userEvent.click(screen.getAllByRole("button", { name: "Save changes" })[0]);
    await waitFor(() => expect(lastCall("SubscriptionCategoryUpdate")[1].input).toMatchObject({ id: "cat1", displayName: "Clubs", isActive: true }));

    // Al guardar se vuelve a la lista: re-obtener la fila de categoría para borrarla.
    // (El mock de lista sigue devolviendo el displayName original.)
    const rowAgain = (await screen.findAllByRole("cell", { name: "Clubs & Academies" }))[0].closest("tr");
    await userEvent.click(within(rowAgain).getByRole("button", { name: "Remove" }));
    await waitFor(() => expect(lastCall("SubscriptionCategoryDelete")[1]).toEqual({ id: "cat1" }));
  });
});
