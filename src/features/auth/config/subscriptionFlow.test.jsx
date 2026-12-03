import { describe, it, expect, vi, beforeEach } from "vitest";
import { Routes, Route } from "react-router-dom";
import { render, screen } from "../../../test/test-utils";
import { REGISTRATION_PROFILES, registrationProfile, mapBackendRole, ROLES } from "./roles";
import RegisterForm from "../components/RegisterForm";

vi.mock("../../../lib/graphqlClient", async (orig) => ({ ...(await orig()), graphqlRequest: vi.fn() }));
import { graphqlRequest } from "../../../lib/graphqlClient";
import CheckoutPage from "../../checkout/pages/CheckoutPage";

const API_USER_TYPES = ["SUPER_ADMIN", "CLUB_ADMIN", "REFEREE", "COACH", "PREMIUM", "PUBLIC"];
const PLAN_CODES = ["ACADEMIES", "AGENTS", "BETTING", "CLUBS", "COACHES", "FANS", "PLAYER_PKG1", "PLAYER_PKG2", "MEDIA", "REFEREES", "SCOUTS"];

describe("plan → registro → acceso", () => {
  it("offers a registration profile for every subscription plan, Scout included, with userTypes the API accepts", () => {
    expect(registrationProfile("SCOUTS")?.key).toBe("scout");
    for (const p of REGISTRATION_PROFILES) {
      expect(API_USER_TYPES).toContain(p.userType);
      expect(PLAN_CODES).toContain(p.plan);
    }
  });

  it("shows Scout in the sign-up form and preselects the plan chosen in /membership", () => {
    render(<RegisterForm onSubmit={() => {}} defaultProfile="scout" />);
    expect(screen.getByRole("option", { name: "Scout" })).toBeInTheDocument();
    expect(screen.getByLabelText(/account type|tipo/i)).toHaveValue("scout");
  });

  it("only gives the internal control panel to administrators", () => {
    expect(mapBackendRole("SUPER_ADMIN")).toBe(ROLES.PLATFORM_ADMIN);
    expect(mapBackendRole("COACH")).toBe(ROLES.COACH);
    expect(mapBackendRole("CLUB_ADMIN")).toBe(ROLES.CLUB);
    expect(mapBackendRole("PREMIUM")).toBe(ROLES.MEMBER);
    expect(mapBackendRole("PUBLIC")).toBe(ROLES.MEMBER);
    expect(mapBackendRole(undefined)).toBe(ROLES.MEMBER);
  });
});

describe("checkout keeps the chosen plan", () => {
  beforeEach(() => {
    graphqlRequest.mockReset();
    graphqlRequest.mockImplementation(async (q) => (q.includes("subscriptionPlans")
      ? { subscriptionPlans: { items: [{ id: "p-scouts", code: "SCOUTS", name: "Scouts", priceAnnual: 150, priceMonthly: 15, requiresVerification: false }], meta: { total: 1 } } }
      : {}));
  });

  it("restores the plan and billing period from the URL after a reload (no router state)", async () => {
    render(<Routes><Route path="/checkout" element={<CheckoutPage />} /></Routes>, { route: "/checkout?plan=SCOUTS&billing=MONTHLY" });
    expect(await screen.findByText("Scouts")).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: /Monthly/ })).toBeChecked();
    expect(screen.getByRole("button", { name: /Pay €15/ })).toBeInTheDocument();
  });
});
