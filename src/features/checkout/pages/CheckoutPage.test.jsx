import { describe, it, expect } from "vitest";
import { Routes, Route } from "react-router-dom";
import { render, screen, userEvent } from "../../../test/test-utils";
import CheckoutPage from "./CheckoutPage";
import CheckoutSuccessPage from "./CheckoutSuccessPage";
import CheckoutFailedPage from "./CheckoutFailedPage";

// Full checkout flow against the real mock gateway (checkoutApi). We rely on its
// deterministic rule: card 4000 0000 0000 0002 is declined; anything else passes.
const PLAN_STATE = { plan: { name: "Clubs", price: "€500" } };

const renderAt = (route) =>
  render(
    <Routes>
      <Route path="/checkout" element={<CheckoutPage />} />
      <Route path="/checkout/success" element={<CheckoutSuccessPage />} />
      <Route path="/checkout/failed" element={<CheckoutFailedPage />} />
      <Route path="/membership" element={<div>MEMBERSHIP</div>} />
    </Routes>,
    { route },
  );

// MemoryRouter's initialEntries accepts a location object, so we can seed state.
const withPlan = () => renderAt({ pathname: "/checkout", state: PLAN_STATE });

const fillCard = async (number) => {
  await userEvent.type(screen.getByPlaceholderText("Sadio Mané"), "Test User");
  await userEvent.type(screen.getByPlaceholderText("4242 4242 4242 4242"), number);
  await userEvent.type(screen.getByPlaceholderText("08/28"), "08/28");
  await userEvent.type(screen.getByPlaceholderText("123"), "123");
};

describe("Checkout flow", () => {
  it("shows the order summary for the selected plan", () => {
    withPlan();
    expect(screen.getByText("Clubs")).toBeInTheDocument();
    expect(screen.getByText("€500")).toBeInTheDocument();
  });

  it("auto-formats the card number in groups of 4 and inserts the expiry slash", async () => {
    withPlan();
    const card = screen.getByPlaceholderText("4242 4242 4242 4242");
    await userEvent.type(card, "4242424242424242");
    expect(card).toHaveValue("4242 4242 4242 4242");

    const expiry = screen.getByPlaceholderText("08/28");
    await userEvent.type(expiry, "0828"); // digits only — the slash is auto-inserted
    expect(expiry).toHaveValue("08/28");
  });

  it("rejects non-numeric input in the card field", async () => {
    withPlan();
    const card = screen.getByPlaceholderText("4242 4242 4242 4242");
    await userEvent.type(card, "abc4242xyz");
    expect(card).toHaveValue("4242");
  });

  it("processes a successful payment and lands on the success view", async () => {
    withPlan();
    await fillCard("4242424242424242");
    await userEvent.click(screen.getByRole("button", { name: /Pay/ }));
    expect(await screen.findByText("Payment successful", undefined, { timeout: 4000 })).toBeInTheDocument();
  });

  it("routes to the failed view when the declined test card is used", async () => {
    withPlan();
    await fillCard("4000000000000002");
    await userEvent.click(screen.getByRole("button", { name: /Pay/ }));
    expect(await screen.findByText("Payment failed", undefined, { timeout: 4000 })).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent(/declined/i);
  });

  it("shows a fallback when visited without a plan", () => {
    renderAt("/checkout");
    expect(screen.getByText(/No plan selected/)).toBeInTheDocument();
  });
});
