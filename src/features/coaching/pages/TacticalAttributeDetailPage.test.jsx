import { describe, it, expect, vi, beforeEach } from "vitest";
import { Routes, Route } from "react-router-dom";
import { render, screen } from "../../../test/test-utils";
import { mockGraphqlByOperation, list } from "../../../test/graphqlMock";

vi.mock("../../../lib/graphqlClient", async (orig) => ({
  ...(await orig()),
  graphqlRequest: vi.fn(),
}));
import { graphqlRequest } from "../../../lib/graphqlClient";
import TacticalAttributeDetailPage from "./TacticalAttributeDetailPage";

describe("TacticalAttributeDetailPage", () => {
  beforeEach(() => {
    graphqlRequest.mockReset();
    mockGraphqlByOperation(graphqlRequest, {
      CoachTacticalAttribute: { coachTacticalAttribute: { id: "a1", code: "PRESS", displayName: "High press", description: "Pressing intensity", isActive: true, createdAt: "2025-01-01T00:00:00Z" } },
      Coaches: { coaches: list([
        { id: "c1", firstName: "Walid", lastName: "Regragui" },
        { id: "c2", firstName: "Aliou", lastName: "Cissé" },
      ]) },
      CoachAttributeScores: { coachAttributeScores: list([
        { id: "s1", coachId: "c1", attributeId: "a1", scoreValue: 88, isCurrent: true },
        { id: "s2", coachId: "c2", attributeId: "a1", scoreValue: 91, isCurrent: true },
        { id: "s3", coachId: "c2", attributeId: "a1", scoreValue: 70, isCurrent: false },
        { id: "s4", coachId: "c1", attributeId: "other", scoreValue: 99, isCurrent: true },
      ]) },
    });
  });

  it("renders the attribute and ranks coaches by their current score", async () => {
    render(
      <Routes><Route path="/tactical-attributes/:id" element={<TacticalAttributeDetailPage />} /></Routes>,
      { route: "/tactical-attributes/a1" },
    );
    expect((await screen.findAllByText("High press")).length).toBeGreaterThan(0);
    expect(screen.getAllByText("Pressing intensity").length).toBeGreaterThan(0);
    expect(await screen.findByText("Aliou Cissé")).toBeInTheDocument();
    const names = screen.getAllByText(/Regragui|Cissé/).map((n) => n.textContent);
    expect(names).toEqual(["Aliou Cissé", "Walid Regragui"]);
    expect(screen.queryByText("70")).not.toBeInTheDocument();
    expect(screen.queryByText("99")).not.toBeInTheDocument();
  });
});
