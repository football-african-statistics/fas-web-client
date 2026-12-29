import { describe, it, expect, vi, beforeEach } from "vitest";
import { Routes, Route } from "react-router-dom";
import { render, screen, userEvent } from "../../../test/test-utils";
import { mockGraphqlByOperation, list } from "../../../test/graphqlMock";

vi.mock("../../../lib/graphqlClient", async (orig) => ({
  ...(await orig()),
  graphqlRequest: vi.fn(),
}));
import { graphqlRequest } from "../../../lib/graphqlClient";
import CoachHistoryDetailPage from "./CoachHistoryDetailPage";

const H1 = { id: "h1", coachId: "c1", teamName: "Al Ahly", countryCode: "EG", role: "Head coach", startYear: 2019, endYear: 2023, achievementBadge: "CAF Champions League", createdAt: "2024-01-01T00:00:00Z" };
const H2 = { id: "h2", coachId: "c1", teamName: "Mamelodi Sundowns", countryCode: "ZA", role: "Head coach", startYear: 2012, endYear: 2019, achievementBadge: null, createdAt: "2024-01-01T00:00:00Z" };
const H3 = { id: "h3", coachId: "other", teamName: "Wydad AC", countryCode: "MA", role: "Assistant", startYear: 2020, endYear: null, achievementBadge: null, createdAt: "2024-01-01T00:00:00Z" };

const renderAt = (id) =>
  render(
    <Routes>
      <Route path="/coach-history/:id" element={<CoachHistoryDetailPage />} />
    </Routes>,
    { route: `/coach-history/${id}` },
  );

describe("CoachHistoryDetailPage", () => {
  beforeEach(() => {
    graphqlRequest.mockReset();
    mockGraphqlByOperation(graphqlRequest, {
      CoachHistory: (vars) => ({ coachHistory: [H1, H2, H3].find((h) => h.id === vars.id) ?? null }),
      Coach: { coach: { id: "c1", firstName: "Pitso", lastName: "Mosimane" } },
      CoachHistories: { coachHistories: list([H1, H2, H3]) },
    });
  });

  it("renders the stint with its coach, period, achievement and the coach's other stints", async () => {
    renderAt("h1");
    expect((await screen.findAllByText("Al Ahly")).length).toBeGreaterThan(0);
    expect(await screen.findByText("Pitso Mosimane · 2019–2023")).toBeInTheDocument();
    expect(screen.getAllByText(/CAF Champions League/).length).toBeGreaterThan(0);
    expect(screen.getByText("EG")).toBeInTheDocument();
    expect((await screen.findAllByText("Mamelodi Sundowns")).length).toBeGreaterThan(0);
    expect(screen.queryByText("Wydad AC")).not.toBeInTheDocument();

    await userEvent.click(screen.getAllByText("Mamelodi Sundowns")[0]);
    expect((await screen.findAllByText(/Mamelodi Sundowns/)).length).toBeGreaterThan(0);
  });

  it("shows not found for an unknown id", async () => {
    renderAt("nope");
    expect(await screen.findByText("Record not found")).toBeInTheDocument();
  });
});
