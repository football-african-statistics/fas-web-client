import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, userEvent, waitFor } from "../../../test/test-utils";

vi.mock("../../../lib/graphqlClient", async (orig) => ({
  ...(await orig()),
  graphqlRequest: vi.fn(),
}));
import { graphqlRequest } from "../../../lib/graphqlClient";
import CompetitionsAdmin from "./CompetitionsAdmin";

const SEASON = { id: "s1", code: "2025-26", name: "2025/26", isActive: true };
const COMPETITION = {
  id: "c1",
  seasonId: "s1",
  name: "Botola Pro",
  code: "MAR-1",
  competitionType: "LEAGUE",
  divisionLevel: 1,
  countryCode: "MA",
  federationId: null,
  gender: "MASCULINE",
  isActive: true,
};
const meta = { total: 1, page: 1, limit: 15, totalPages: 1, hasNextPage: false, hasPreviousPage: false };

const routeByQuery = (query) => {
  if (query.includes("query Competitions")) return { competitions: { items: [COMPETITION], meta } };
  if (query.includes("query Seasons")) return { seasons: { items: [SEASON], meta } };
  if (query.includes("query Federations")) return { federations: { items: [], meta: { ...meta, total: 0 } } };
  if (query.includes("query Countries")) return { countries: { items: [], meta: { ...meta, total: 0 } } };
  if (query.includes("CompetitionCreate")) return { competitionCreate: { ...COMPETITION, id: "c2" } };
  return {};
};

describe("CompetitionsAdmin", () => {
  beforeEach(() => {
    graphqlRequest.mockReset();
    graphqlRequest.mockImplementation((query) => Promise.resolve(routeByQuery(query)));
  });

  it("renders competitions with their season name", async () => {
    render(<CompetitionsAdmin />);
    expect(await screen.findByText("Botola Pro")).toBeInTheDocument();
    expect(await screen.findByRole("cell", { name: "2025/26" })).toBeInTheDocument();
  });

  it("creates a competition converting divisionLevel to a number", async () => {
    render(<CompetitionsAdmin />, {
      preloadedState: { auth: { user: { id: "u-admin", name: "Admin", email: "admin@fas.africa", role: "platform_admin" }, status: "idle", error: null } },
    });
    await screen.findByText("Botola Pro");
    // El formulario vive en una vista aparte: abrirlo con el botón de cabecera.
    await userEvent.click(screen.getByRole("button", { name: "Add competition" }));
    await screen.findByRole("option", { name: "2025/26" });
    await userEvent.type(screen.getByPlaceholderText("e.g. Botola Pro"), "Elite One");
    await userEvent.type(screen.getByPlaceholderText("e.g. AFCON-2025 · MAR-BOTOLA"), "CMR-1");
    await userEvent.type(screen.getByPlaceholderText("1 = top division"), "1");
    // Selects in field order: [0] season, [1] type, [2] country, [3] federation, [4] gender, [5] active.
    const [seasonSelect, typeSelect] = screen.getAllByRole("combobox");
    await userEvent.selectOptions(seasonSelect, "s1");
    await userEvent.selectOptions(typeSelect, "LEAGUE");
    const addButtons = screen.getAllByRole("button", { name: "Add competition" });
    await userEvent.click(addButtons[addButtons.length - 1]);

    await waitFor(() => {
      const call = graphqlRequest.mock.calls.find((c) => c[0].includes("CompetitionCreate"));
      expect(call).toBeTruthy();
      expect(call[1].input).toEqual({
        name: "Elite One",
        code: "CMR-1",
        seasonId: "s1",
        competitionType: "LEAGUE",
        divisionLevel: 1,
      });
      expect(call[2]?.auth).toBe(true);
    });
  });
});
