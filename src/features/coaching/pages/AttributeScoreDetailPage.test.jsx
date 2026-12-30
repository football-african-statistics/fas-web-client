import { describe, it, expect, vi, beforeEach } from "vitest";
import { Routes, Route } from "react-router-dom";
import { render, screen, userEvent } from "../../../test/test-utils";
import { mockGraphqlByOperation, list } from "../../../test/graphqlMock";

vi.mock("../../../lib/graphqlClient", async (orig) => ({
  ...(await orig()),
  graphqlRequest: vi.fn(),
}));
import { graphqlRequest } from "../../../lib/graphqlClient";
import AttributeScoreDetailPage from "./AttributeScoreDetailPage";

const S_NOW = { id: "s2", coachId: "c1", attributeId: "a1", scoreValue: 88, evaluationDate: "2026-03-01T00:00:00Z", isCurrent: true, createdAt: "2026-03-01T00:00:00Z" };
const S_OLD = { id: "s1", coachId: "c1", attributeId: "a1", scoreValue: 74, evaluationDate: "2025-03-01T00:00:00Z", isCurrent: false, createdAt: "2025-03-01T00:00:00Z" };
const S_OTHER = { id: "s3", coachId: "c1", attributeId: "a2", scoreValue: 60, evaluationDate: "2026-03-01T00:00:00Z", isCurrent: true, createdAt: "2026-03-01T00:00:00Z" };

describe("AttributeScoreDetailPage", () => {
  beforeEach(() => {
    graphqlRequest.mockReset();
    mockGraphqlByOperation(graphqlRequest, {
      CoachAttributeScore: (vars) => ({ coachAttributeScore: [S_NOW, S_OLD, S_OTHER].find((s) => s.id === vars.id) ?? null }),
      Coach: { coach: { id: "c1", firstName: "Walid", lastName: "Regragui" } },
      CoachTacticalAttribute: { coachTacticalAttribute: { id: "a1", code: "PRESS", displayName: "High press", description: null, isActive: true } },
      CoachAttributeScores: { coachAttributeScores: list([S_NOW, S_OLD, S_OTHER]) },
    });
  });

  it("renders the rating with coach, attribute and its evolution for the same attribute", async () => {
    render(
      <Routes>
        <Route path="/coach-scores/:id" element={<AttributeScoreDetailPage />} />
        <Route path="/tactical-attributes/:id" element={<div>ATTRIBUTE PAGE</div>} />
      </Routes>,
      { route: "/coach-scores/s2" },
    );
    expect((await screen.findAllByText("High press")).length).toBeGreaterThan(0);
    expect((await screen.findAllByText("Walid Regragui")).length).toBeGreaterThan(0);
    expect(screen.getAllByText("88 / 100").length).toBeGreaterThan(0);
    expect(await screen.findByText("74")).toBeInTheDocument();
    expect(screen.queryByText("60")).not.toBeInTheDocument();

    // El valor enlazado de la ficha (la miga de pan también muestra el nombre).
    await userEvent.click(screen.getAllByText("High press").find((el) => el.className.includes("blue")));
    expect(await screen.findByText("ATTRIBUTE PAGE")).toBeInTheDocument();
  });
});
