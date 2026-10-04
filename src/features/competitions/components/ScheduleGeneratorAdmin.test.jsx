import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, userEvent } from "../../../test/test-utils";
import { mockGraphqlByOperation, list } from "../../../test/graphqlMock";

vi.mock("../../../lib/graphqlClient", async (orig) => ({
  ...(await orig()),
  graphqlRequest: vi.fn(),
}));
import { graphqlRequest } from "../../../lib/graphqlClient";
import ScheduleGeneratorAdmin from "./ScheduleGeneratorAdmin";
import { authState } from "../../auth/config/authState";

const API = {
  Stages: { stages: list([
    { id: "st1", competitionId: "c1", name: "Regular season", stageType: "ROUND_ROBIN" },
    { id: "ko", competitionId: "c2", name: "Knockout", stageType: "KNOCKOUT" },
  ]) },
  Competitions: { competitions: list([
    { id: "c1", name: "Botola Pro", competitionType: "LEAGUE" },
    { id: "c2", name: "Coupe du Trône", competitionType: "CUP" },
    { id: "c3", name: "AFCON 2027", competitionType: "HYBRID" },
  ]) },
  Teams: { teams: list([{ id: "t1", name: "Wydad AC" }, { id: "t2", name: "Raja CA" }, { id: "t3", name: "FAR Rabat" }]) },
  LeagueScheduleGenerate: { leagueScheduleGenerate: { stageId: "st1", matchdays: 6, matchesCreated: 6 } },
  HybridGroupsGenerate: { hybridGroupsGenerate: { competitionId: "c3", groupsCreated: 2 } },
};

describe("ScheduleGeneratorAdmin", () => {
  beforeEach(() => {
    graphqlRequest.mockReset();
    mockGraphqlByOperation(graphqlRequest, API);
  });

  it("generates a round-robin league schedule for the selected teams", async () => {
    render(<ScheduleGeneratorAdmin />, { preloadedState: authState("platform_admin") });
    await screen.findByRole("option", { name: "Botola Pro · Regular season" });
    expect(screen.queryByRole("option", { name: /Knockout/ })).not.toBeInTheDocument();

    await userEvent.selectOptions(screen.getByRole("combobox", { name: "Target" }), "st1");
    await userEvent.click(await screen.findByRole("checkbox", { name: "Wydad AC" }));
    await userEvent.click(screen.getByRole("checkbox", { name: "Raja CA" }));
    await userEvent.click(screen.getByRole("button", { name: "Generate" }));

    expect(await screen.findByText("Created 6 matches over 6 matchdays.")).toBeInTheDocument();
    const call = graphqlRequest.mock.calls.find((c) => c[0].includes("LeagueScheduleGenerate"));
    expect(call[1]).toEqual({ input: { stageId: "st1", teamIds: ["t1", "t2"] } });
  });

  it("builds hybrid groups from the per-team group letters", async () => {
    render(<ScheduleGeneratorAdmin />, { preloadedState: authState("platform_admin") });
    await userEvent.selectOptions(screen.getByRole("combobox", { name: "Generator" }), "hybridGroups");
    await screen.findByRole("option", { name: "AFCON 2027" });
    await userEvent.selectOptions(screen.getByRole("combobox", { name: "Target" }), "c3");
    await userEvent.selectOptions(await screen.findByRole("combobox", { name: "Group for Wydad AC" }), "A");
    await userEvent.selectOptions(screen.getByRole("combobox", { name: "Group for Raja CA" }), "B");
    await userEvent.selectOptions(screen.getByRole("combobox", { name: "Group for FAR Rabat" }), "A");
    await userEvent.click(screen.getByRole("button", { name: "Generate" }));

    expect(await screen.findByText("Created 2 groups.")).toBeInTheDocument();
    const call = graphqlRequest.mock.calls.find((c) => c[0].includes("HybridGroupsGenerate"));
    expect(call[1].input).toEqual({
      competitionId: "c3",
      groups: [
        { name: "Group A", teamIds: ["t1", "t3"], qualifiers: 2 },
        { name: "Group B", teamIds: ["t2"], qualifiers: 2 },
      ],
    });
  });
});
