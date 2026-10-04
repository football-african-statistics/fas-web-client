import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, userEvent, waitFor } from "../../../test/test-utils";
import { mockGraphqlByOperation, list } from "../../../test/graphqlMock";

vi.mock("../../../lib/graphqlClient", async (orig) => ({
  ...(await orig()),
  graphqlRequest: vi.fn(),
}));
import { graphqlRequest } from "../../../lib/graphqlClient";
import RefereeEvaluationsAdmin from "./RefereeEvaluationsAdmin";
import { authState } from "../../auth/config/authState";

const EVALUATION = {
  id: "e1", refereeId: "r1", matchId: null, gameControl: 8, ruleApplication: 7, positioning: 9, communication: 8,
  overallScore: 8, physicalCondition: null, conflictedDecisions: 0, reportNotes: "Solid", createdAt: "2026-05-19T00:00:00Z",
};

const API = {
  Referees: { referees: list([{ id: "r1", firstName: "Mustapha", lastName: "Ghorbal" }]) },
  RefereeEvaluations: { refereeEvaluations: [EVALUATION] },
  RefereeEvaluationUpdate: (vars) => ({ refereeEvaluationUpdate: { ...EVALUATION, ...vars.input } }),
  RefereeEvaluationDelete: { refereeEvaluationDelete: true },
};

const lastCall = (op) => graphqlRequest.mock.calls.filter((c) => c[0].includes(op)).at(-1);

describe("RefereeEvaluationsAdmin", () => {
  beforeEach(() => {
    graphqlRequest.mockReset();
    mockGraphqlByOperation(graphqlRequest, API);
    vi.spyOn(window, "confirm").mockReturnValue(true);
  });

  it("edits and deletes an evaluation of the selected referee", async () => {
    render(<RefereeEvaluationsAdmin />, { preloadedState: authState("platform_admin") });
    await screen.findByRole("option", { name: "Mustapha Ghorbal" });
    await userEvent.selectOptions(screen.getByRole("combobox", { name: "Referee" }), "r1");
    await screen.findByRole("cell", { name: "2026-05-19" });

    await userEvent.click(screen.getByRole("button", { name: "Edit" }));
    const notes = screen.getByPlaceholderText("Optional", { selector: "input" });
    await waitFor(() => expect(notes).toHaveValue("Solid"));
    await userEvent.clear(notes);
    await userEvent.type(notes, "Very solid");
    await userEvent.click(screen.getByRole("button", { name: "Save changes" }));
    await waitFor(() => expect(lastCall("RefereeEvaluationUpdate")[1].input).toMatchObject({
      id: "e1", reportNotes: "Very solid", gameControl: 8, positioning: 9,
    }));

    await userEvent.click(screen.getByRole("button", { name: "Remove" }));
    await waitFor(() => expect(lastCall("RefereeEvaluationDelete")[1]).toEqual({ id: "e1" }));
  });
});
