import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, userEvent, waitFor, within } from "../../../test/test-utils";
import { mockGraphqlByOperation, list } from "../../../test/graphqlMock";

vi.mock("../../../lib/graphqlClient", async (orig) => ({
  ...(await orig()),
  graphqlRequest: vi.fn(),
}));
import { graphqlRequest } from "../../../lib/graphqlClient";
import CallUpsAdmin from "./CallUpsAdmin";
import { authState } from "../../auth/config/authState";

const DRAFT = {
  id: "cu1", teamId: "nga", title: "AFCON 2027 — final squad", competition: "AFCON",
  windowStart: "2027-01-05T00:00:00Z", windowEnd: "2027-02-05T00:00:00Z", status: "DRAFT", publishedAt: null,
  players: [{ id: "row1", playerId: "p1", shirtNumber: 9, isCaptain: false }],
};

const API = {
  Teams: { teams: list([
    { id: "nga", name: "Nigeria", isNationalTeam: true },
    { id: "eny", name: "Enyimba FC", isNationalTeam: false },
  ]) },
  Players: { players: list([
    { id: "p1", firstName: "Victor", lastName: "Osimhen", position: "FORWARD" },
    { id: "p2", firstName: "William", lastName: "Troost-Ekong", position: "DEFENDER" },
  ]) },
  SquadCallUps: (vars) => ({ squadCallUps: vars.teamId === "nga" ? [DRAFT] : [] }),
  SquadCallUpCreate: (vars) => ({ squadCallUpCreate: { ...DRAFT, id: "cu2", ...vars.input, players: [] } }),
  SquadCallUpAddPlayer: { squadCallUpAddPlayer: DRAFT },
  SquadCallUpRemovePlayer: { squadCallUpRemovePlayer: true },
  SquadCallUpPublish: { squadCallUpPublish: { ...DRAFT, publishedAt: "2026-10-03T00:00:00Z" } },
};

describe("CallUpsAdmin", () => {
  beforeEach(() => {
    graphqlRequest.mockReset();
    mockGraphqlByOperation(graphqlRequest, API);
    vi.spyOn(window, "confirm").mockReturnValue(true);
  });

  it("offers only national teams and creates a call-up for the selected one", async () => {
    render(<CallUpsAdmin />, { preloadedState: authState("platform_admin") });
    const team = screen.getByRole("combobox", { name: "National team" });
    await screen.findByRole("option", { name: "Nigeria" });
    expect(screen.queryByRole("option", { name: "Enyimba FC" })).not.toBeInTheDocument();

    await userEvent.selectOptions(team, "nga");
    expect(await screen.findByText("AFCON 2027 — final squad")).toBeInTheDocument();
    expect(screen.getByText("Draft")).toBeInTheDocument();

    // El formulario de alta vive en una vista aparte: abrirlo primero.
    await userEvent.click(screen.getByRole("button", { name: "Create call-up" }));
    await userEvent.type(screen.getByPlaceholderText("e.g. AFCON 2027 — final squad"), "Friendly vs Ghana");
    const createButtons = screen.getAllByRole("button", { name: "Create call-up" });
    await userEvent.click(createButtons[createButtons.length - 1]);
    await waitFor(() => {
      const call = graphqlRequest.mock.calls.find((c) => c[0].includes("SquadCallUpCreate"));
      expect(call[1].input).toEqual({ teamId: "nga", title: "Friendly vs Ghana" });
      expect(call[2].auth).toBe(true);
    });
  });

  it("manages the players of a call-up and publishes it", async () => {
    render(<CallUpsAdmin />, { preloadedState: authState("platform_admin") });
    await screen.findByRole("option", { name: "Nigeria" });
    await userEvent.selectOptions(screen.getByRole("combobox", { name: "National team" }), "nga");
    await screen.findByText("AFCON 2027 — final squad");

    await userEvent.click(screen.getByRole("button", { name: "Players" }));
    const card = (await screen.findByText(/1 player\(s\)/)).closest(".card") ?? document.body;
    expect(within(card).getByText("Victor Osimhen")).toBeInTheDocument();

    // Solo se ofrecen jugadores que aún no están convocados.
    const pick = screen.getByRole("combobox", { name: "Player to call up" });
    expect(within(pick).queryByRole("option", { name: /Osimhen/ })).not.toBeInTheDocument();
    await userEvent.selectOptions(pick, "p2");
    await userEvent.type(screen.getByRole("spinbutton", { name: "Shirt number" }), "5");
    await userEvent.click(screen.getByRole("checkbox", { name: "Captain" }));
    await userEvent.click(screen.getByRole("button", { name: "Add to call-up" }));
    await waitFor(() => {
      const call = graphqlRequest.mock.calls.find((c) => c[0].includes("SquadCallUpAddPlayer"));
      expect(call[1].input).toEqual({ callUpId: "cu1", playerId: "p2", shirtNumber: 5, isCaptain: true });
    });

    await userEvent.click(screen.getAllByRole("button", { name: "Remove" })[0]);
    await waitFor(() => {
      const call = graphqlRequest.mock.calls.find((c) => c[0].includes("SquadCallUpRemovePlayer"));
      expect(call[1]).toEqual({ callUpPlayerId: "row1" });
    });

    await userEvent.click(screen.getByRole("button", { name: "Publish" }));
    await waitFor(() => {
      const call = graphqlRequest.mock.calls.find((c) => c[0].includes("SquadCallUpPublish"));
      expect(call[1]).toEqual({ id: "cu1" });
    });
  });
});
