import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, userEvent, waitFor } from "../../../test/test-utils";
import { mockGraphqlByOperation, list } from "../../../test/graphqlMock";

vi.mock("../../../lib/graphqlClient", async (orig) => ({
  ...(await orig()),
  graphqlRequest: vi.fn(),
}));
import { graphqlRequest } from "../../../lib/graphqlClient";
import MatchLineupsAdmin from "./MatchLineupsAdmin";
import { authState } from "../../auth/config/authState";

const API = {
  Matches: { matches: list([{ id: "m1", homeTeamId: "t1", awayTeamId: "t2", kickOff: "2026-05-18T18:00:00Z" }]) },
  Teams: { teams: list([{ id: "t1", name: "Wydad AC" }, { id: "t2", name: "Raja CA" }]) },
  Players: { players: list([
    { id: "p1", firstName: "Ayoub", lastName: "El Kaabi", teamId: "t1" },
    { id: "p3", firstName: "Other", lastName: "Player", teamId: "t3" },
  ]) },
  MatchLineups: (vars) => ({ matchLineups: vars.matchId === "m1" ? [
    { id: "l1", matchId: "m1", teamId: "t2", playerId: null, playerName: "Guest Keeper", role: "STARTER", shirtNumber: 1, isCaptain: false, isGoalkeeper: true },
  ] : [] }),
  MatchLineupCreate: (vars) => ({ matchLineupCreate: { id: "l2", ...vars.input } }),
  MatchLineupDelete: { matchLineupDelete: true },
};

describe("MatchLineupsAdmin", () => {
  beforeEach(() => {
    graphqlRequest.mockReset();
    mockGraphqlByOperation(graphqlRequest, API);
    vi.spyOn(window, "confirm").mockReturnValue(true);
  });

  it("lists the lineup of the selected match and adds / removes players", async () => {
    render(<MatchLineupsAdmin />, { preloadedState: authState("platform_admin") });
    expect(screen.getByText("Select a match to see and edit its lineups.")).toBeInTheDocument();

    const picker = await screen.findByRole("combobox", { name: "Match" });
    await screen.findByRole("option", { name: /Wydad AC vs Raja CA/ });
    await userEvent.selectOptions(picker, "m1");

    // Jugador sin ficha: se muestra su playerName.
    expect(await screen.findByText("Guest Keeper")).toBeInTheDocument();
    expect(screen.getByText("GK")).toBeInTheDocument();

    // El formulario de alta vive en una vista aparte: abrirlo primero.
    await userEvent.click(screen.getByRole("button", { name: "Add to lineup" }));

    // Solo los jugadores de los equipos del partido (dentro del formulario).
    expect(screen.queryByRole("option", { name: /Other Player/ })).not.toBeInTheDocument();

    // Selects del formulario: [0] match (toolbar), [1] team, [2] player, [3] role.
    const [, teamSelect, playerSelect, roleSelect] = screen.getAllByRole("combobox");
    await userEvent.selectOptions(teamSelect, "t1");
    await userEvent.selectOptions(playerSelect, "p1");
    await userEvent.selectOptions(roleSelect, "STARTER");
    await userEvent.type(screen.getByPlaceholderText("e.g. 9"), "9");
    const addButtons = screen.getAllByRole("button", { name: "Add to lineup" });
    await userEvent.click(addButtons[addButtons.length - 1]);
    await waitFor(() => {
      const call = graphqlRequest.mock.calls.find((c) => c[0].includes("MatchLineupCreate"));
      expect(call[1].input).toEqual({ matchId: "m1", teamId: "t1", playerId: "p1", role: "STARTER", shirtNumber: 9 });
      expect(call[2].auth).toBe(true);
    });

    await userEvent.click(screen.getByRole("button", { name: "Remove" }));
    await waitFor(() => {
      const call = graphqlRequest.mock.calls.find((c) => c[0].includes("MatchLineupDelete"));
      expect(call[1]).toEqual({ id: "l1" });
    });
  });
});
