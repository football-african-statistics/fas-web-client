import { describe, it, expect } from "vitest";
import { Routes, Route } from "react-router-dom";
import { render, screen, userEvent } from "../../../test/test-utils";
import CheckoutPage from "./CheckoutPage";

/*
 * El checkout ahora usa el backend real (subscriptionCheckout) y redirige a
 * Payit; el resultado se confirma por polling en la success page. Esos caminos
 * requieren red/mocks de API, así que aquí cubrimos solo lo testeable sin
 * backend: el resumen del plan, el fallback sin plan y la validación del form.
 */
const PLAN_STATE = {
  plan: { id: "plan-uuid", code: "CLUBS", name: "Clubs", priceAnnual: 500, priceMonthly: 50 },
};

const renderAt = (route) =>
  render(
    <Routes>
      <Route path="/checkout" element={<CheckoutPage />} />
      <Route path="/membership" element={<div>MEMBERSHIP</div>} />
    </Routes>,
    { route },
  );

const withPlan = () => renderAt({ pathname: "/checkout", state: PLAN_STATE });

describe("Checkout page", () => {
  it("shows the order summary for the selected plan with billing options", () => {
    withPlan();
    expect(screen.getByText("Clubs")).toBeInTheDocument();
    // Annual (€500) appears in both the period selector and the total.
    expect(screen.getAllByText("€500").length).toBeGreaterThanOrEqual(1);
    // Monthly (€50) is offered as an alternate billing period.
    expect(screen.getByText("€50")).toBeInTheDocument();
  });

  it("collects contact and billing fields (real checkout input)", () => {
    withPlan();
    expect(screen.getByRole("button", { name: /Pay/ })).toBeInTheDocument();
    // The full billing form is rendered (card number field present by default).
    expect(screen.getByPlaceholderText("4242 4242 4242 4242")).toBeInTheDocument();
  });

  it("auto-formats the card number in groups of 4", async () => {
    withPlan();
    const card = screen.getByPlaceholderText("4242 4242 4242 4242");
    await userEvent.type(card, "4242424242424242");
    expect(card).toHaveValue("4242 4242 4242 4242");
  });

  it("shows a fallback when visited without a plan", () => {
    renderAt("/checkout");
    expect(screen.getByText(/No plan selected/)).toBeInTheDocument();
  });
});
