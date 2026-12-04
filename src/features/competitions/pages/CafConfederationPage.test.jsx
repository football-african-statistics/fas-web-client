import { describe, it, expect, vi, beforeEach } from "vitest";
import { embed } from "../../../test/graphqlMock";
import { render, screen } from "../../../test/test-utils";

vi.mock("../../../lib/graphqlClient", async (orig) => ({
  ...(await orig()),
  graphqlRequest: vi.fn(),
}));
import { graphqlRequest } from "../../../lib/graphqlClient";
import CafConfederationPage from "./CafConfederationPage";

const meta = { total: 1, page: 1, limit: 100, totalPages: 1, hasNextPage: false, hasPreviousPage: false };
const list = (items) => ({ items, meta: { ...meta, total: items.length } });

/** Responde según la operación; `data` sobrescribe los listados vacíos. */
const mockApi = (data = {}) => {
  const d = { competitions: [], stages: [], teams: [], bracket: [], ...data };
  graphqlRequest.mockImplementation((query) => {
    if (query.includes("query Competitions")) return Promise.resolve({ competitions: list(d.competitions) });
    if (query.includes("query Stages")) return Promise.resolve({ stages: list(d.stages) });
    if (query.includes("query Teams")) return Promise.resolve({ teams: list(d.teams) });
    if (query.includes("query CupBracket")) return Promise.resolve({ cupBracket: embed(d.bracket, d) });
    return Promise.resolve({});
  });
};

describe("CafConfederationPage", () => {
  beforeEach(() => {
    graphqlRequest.mockReset();
    mockApi();
  });

  it("shows the last finished edition with its real champion", () => {
    render(<CafConfederationPage />, { route: "/international/caf-conf?ed=2025" });
    expect(screen.getByText("CAF Confederation Cup 2025-26", { selector: ".ch-name" })).toBeInTheDocument();
    expect(screen.getByText("USM Alger", { selector: ".ch-pitch a" })).toHaveAttribute("href", expect.stringMatching(/^\/country\/algeria\/club\//));
  });

  it("renders the current round of the API bracket", async () => {
    mockApi({
      competitions: [{ id: "c1", code: "CAF-CC-2026", name: "CAF Confederation Cup 2025/26", isActive: true }],
      stages: [{ id: "ko", competitionId: "c1", name: "Knockout", stageType: "KNOCKOUT", sortOrder: 1 }],
      teams: [{ id: "t1", name: "Simba SC" }, { id: "t2", name: "Zamalek" }],
      bracket: [
        { id: "sf1", stageId: "ko", round: 1, roundName: "SF", orderInRound: 1, homeTeamId: "t1", awayTeamId: "t2" },
        { id: "f", stageId: "ko", round: 2, roundName: "Final", orderInRound: 1, homeTeamId: null, awayTeamId: null },
      ],
    });
    render(<CafConfederationPage />);
    expect(await screen.findByText("Simba SC")).toBeInTheDocument();
    expect(screen.getByText("Zamalek")).toBeInTheDocument();
    expect(screen.getByText("SF 1")).toBeInTheDocument();
    
  });
});
