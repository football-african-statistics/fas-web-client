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
});
