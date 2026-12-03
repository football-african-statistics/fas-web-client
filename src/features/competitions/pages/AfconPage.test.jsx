import { describe, it, expect, vi, beforeEach } from "vitest";
import { embed } from "../../../test/graphqlMock";
import { render, screen } from "../../../test/test-utils";

vi.mock("../../../lib/graphqlClient", async (orig) => ({
  ...(await orig()),
  graphqlRequest: vi.fn(),
}));
import { graphqlRequest } from "../../../lib/graphqlClient";
import AfconPage from "./AfconPage";

const meta = { total: 1, page: 1, limit: 100, totalPages: 1, hasNextPage: false, hasPreviousPage: false };
const list = (items) => ({ items, meta: { ...meta, total: items.length } });

/** Responde según la operación; `data` sobrescribe los listados vacíos. */
const mockApi = (data = {}) => {
  const d = { competitions: [], stages: [], teams: [], standings: [], ...data };
  graphqlRequest.mockImplementation((query) => {
    if (query.includes("query Competitions")) return Promise.resolve({ competitions: list(d.competitions) });
    if (query.includes("query Stages")) return Promise.resolve({ stages: list(d.stages) });
    if (query.includes("query Teams")) return Promise.resolve({ teams: list(d.teams) });
    if (query.includes("query Standings")) return Promise.resolve({ standings: embed(d.standings, d) });
    return Promise.resolve({});
  });
};

describe("AfconPage", () => {
  beforeEach(() => {
    graphqlRequest.mockReset();
    mockApi();
  });

  it("renders the real edition from ESPN with its champion", () => {
    render(<AfconPage />);
    expect(screen.getByText("AFCON 2025", { selector: ".ch-name" })).toBeInTheDocument();
    expect(screen.getByText("Morocco", { selector: ".ch-pitch a" })).toHaveAttribute("href", "/national-teams/MA");
  });

  it("renders the API edition with its group standings", async () => {
    mockApi({
      competitions: [{ id: "c1", code: "AFCON-2027", name: "AFCON 2027", isActive: true, createdAt: "2026-01-01" }],
      stages: [{ id: "st1", competitionId: "c1", name: "Group stage", stageType: "GROUP", sortOrder: 1, promotionSpots: 2 }],
      teams: [{ id: "t1", name: "Kenya" }, { id: "t2", name: "Uganda" }],
      standings: [
        { id: "s1", stageId: "st1", teamId: "t1", group: "A", position: 1, played: 3, points: 9 },
        { id: "s2", stageId: "st1", teamId: "t2", group: "A", position: 2, played: 3, points: 6 },
      ],
    });
    render(<AfconPage />);
    expect(await screen.findByText(/AFCON 2027/)).toBeInTheDocument();
    expect(await screen.findByText("Kenya")).toBeInTheDocument();
    expect(screen.getAllByText("Uganda").length).toBeGreaterThan(0);
    expect(screen.getByText("AFCON 2027", { selector: ".ch-name" })).toBeInTheDocument();
  });
});
