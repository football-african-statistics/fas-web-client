import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, userEvent, waitFor } from "../../../test/test-utils";
import { mockGraphqlByOperation, list } from "../../../test/graphqlMock";

vi.mock("../../../lib/graphqlClient", async (orig) => ({
  ...(await orig()),
  graphqlRequest: vi.fn(),
}));
import { graphqlRequest } from "../../../lib/graphqlClient";
import MatchEventsAdmin from "./MatchEventsAdmin";
import { authState } from "../../auth/config/authState";

const API = {
  Matches: { matches: list([{ id: "m1", fixtureId: "f1", homeTeamId: "t1", awayTeamId: "t2", status: "LIVE", kickOff: "2026-05-18T18:00:00Z" }]) },
  Teams: { teams: list([{ id: "t1", name: "Wydad AC" }, { id: "t2", name: "Raja CA" }, { id: "t3", name: "FAR Rabat" }]) },
  Players: { players: list([
    { id: "p1", firstName: "Ayoub", lastName: "El Kaabi", teamId: "t1" },
    { id: "p3", firstName: "Other", lastName: "Player", teamId: "t3" },
  ]) },
  MatchEvents: { matchEvents: list([
    { id: "e1", matchId: "m1", eventType: "YELLOW_CARD", minute: 30, teamId: "t2" },
    { id: "e2", matchId: "other", eventType: "GOAL", minute: 5, teamId: "t3" },
  ]) },
  MatchEventCreate: (vars) => ({ matchEventCreate: { id: "e3", ...vars.input } }),
};

describe("MatchEventsAdmin", () => {
  beforeEach(() => {
    graphqlRequest.mockReset();
    mockGraphqlByOperation(graphqlRequest, API);
  });

  it("lists the selected match's events (no remove: the API has no delete) and creates new ones", async () => {
    render(<MatchEventsAdmin />, { preloadedState: authState("platform_admin") });
    expect(screen.getByText("Select a match to see and add its events.")).toBeInTheDocument();

    const picker = await screen.findByRole("combobox", { name: "Match" });
    await screen.findByRole("option", { name: /Wydad AC vs Raja CA/ });
    await userEvent.selectOptions(picker, "m1");

    expect(await screen.findByRole("cell", { name: "YELLOW_CARD" })).toBeInTheDocument();
    expect(screen.queryByRole("cell", { name: "GOAL" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Remove" })).not.toBeInTheDocument();

    // Solo los jugadores de los dos equipos del partido.
    expect(screen.getAllByRole("option", { name: "Ayoub El Kaabi (Wydad AC)" }).length).toBeGreaterThan(0);
    expect(screen.queryByRole("option", { name: /Other Player/ })).not.toBeInTheDocument();

    const [, teamSelect, eventSelect, playerSelect] = screen.getAllByRole("combobox");
    await userEvent.selectOptions(teamSelect, "t1");
    await userEvent.selectOptions(eventSelect, "GOAL");
    await userEvent.type(screen.getByPlaceholderText("e.g. 67"), "67");
    await userEvent.selectOptions(playerSelect, "p1");
    await userEvent.click(screen.getByRole("button", { name: "Add event" }));

    await waitFor(() => {
      const call = graphqlRequest.mock.calls.find((c) => c[0].includes("MatchEventCreate"));
      expect(call[1].input).toEqual({ matchId: "m1", teamId: "t1", eventType: "GOAL", minute: 67, playerId: "p1" });
      expect(call[2].auth).toBe(true);
    });
  });
});
