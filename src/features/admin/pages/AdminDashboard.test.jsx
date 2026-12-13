import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "../../../test/test-utils";
import { mockGraphqlByOperation } from "../../../test/graphqlMock";

vi.mock("../../../lib/graphqlClient", async (orig) => ({
  ...(await orig()),
  graphqlRequest: vi.fn(),
}));
import { graphqlRequest } from "../../../lib/graphqlClient";
import AdminDashboard from "./AdminDashboard";
import { authState } from "../../auth/config/authState";

const meta = (total) => ({
  total,
  page: 1,
  limit: 1,
  totalPages: total,
  hasNextPage: false,
  hasPreviousPage: false,
});

describe("AdminDashboard (overview)", () => {
  beforeEach(() => {
    graphqlRequest.mockReset();
    mockGraphqlByOperation(graphqlRequest, {
      Countries: { countries: { items: [{ id: "c1" }], meta: meta(54) } },
      Competitions: { competitions: { items: [{ id: "x" }], meta: meta(136) } },
      Teams: { teams: { items: [{ id: "t1" }], meta: meta(714) } },
      Players: { players: { items: [{ id: "p1" }], meta: meta(9873) } },
    });
  });

  const renderPage = () =>
    render(<AdminDashboard />, { preloadedState: authState("platform_admin") });

  it("renders the control center overview", () => {
    renderPage();
    expect(screen.getByRole("heading", { name: /Platform Control/ })).toBeInTheDocument();
  });

  it("usa los totales reales de la API en vez de los seeds de demo (2/2/2/2)", async () => {
    renderPage();
    expect(await screen.findByText("54")).toBeInTheDocument();
    expect(screen.getByText("136")).toBeInTheDocument();
    expect(screen.getByText("714")).toBeInTheDocument();
    expect(screen.getByText("9,873")).toBeInTheDocument();
  });

  it("shows quick links to the admin domains (first CRUD of each group)", () => {
    renderPage();
    // Cada tarjeta de dominio enlaza al primer CRUD de su grupo.
    expect(screen.getByRole("link", { name: /Geography/ })).toHaveAttribute(
      "href",
      "/internal/control/geography/continents",
    );
    expect(screen.getByRole("link", { name: /Matches/ })).toHaveAttribute(
      "href",
      "/internal/control/matches/fixtures",
    );
  });

  it("hides users/billing/config cards from operators and links only to allowed sections", () => {
    render(<AdminDashboard />, { preloadedState: authState("operator") });
    expect(screen.getByRole("link", { name: /Geography/ })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /Billing/ })).not.toBeInTheDocument();
    // El operador ve auditoría, pero no la gestión de usuarios.
    const auditCard = screen.getByRole("link", { name: /Audit Log/ });
    expect(auditCard).toHaveAttribute("href", "/internal/control/audit/logs");
    expect(screen.queryByRole("link", { name: /User Management/ })).not.toBeInTheDocument();
  });

  it("hides billing and users from country editors", () => {
    render(<AdminDashboard />, { preloadedState: authState("editor_country") });
    expect(screen.getByRole("link", { name: /Competitions/ })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /User Management/ })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /Billing/ })).not.toBeInTheDocument();
  });
});
