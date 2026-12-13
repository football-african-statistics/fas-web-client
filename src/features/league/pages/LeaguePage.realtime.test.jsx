import { describe, it, expect, vi, beforeEach } from "vitest";
import { act, render, screen, waitFor } from "../../../test/test-utils";
import { mockGraphqlByOperation, list } from "../../../test/graphqlMock";

vi.mock("../../../lib/graphqlClient", async (orig) => ({
  ...(await orig()),
  graphqlRequest: vi.fn(),
}));

let subscriptions;
vi.mock("../../../lib/wsClient", () => ({
  useSubscription: (query, variables, options) => {
    subscriptions.push({ query, variables, options });
    return { error: null, isConnected: Boolean(options.enabled) };
  },
}));

const standingsSubscription = () =>
  subscriptions.findLast((s) => s.query.includes("standingsUpdated"));

import { graphqlRequest } from "../../../lib/graphqlClient";
import LeaguePage from "./LeaguePage";

const competition = {
  id: "c1",
  code: "NGA-NPFL",
  name: "NPFL",
  competitionType: "LEAGUE",
  countryCode: "NG",
  isActive: true,
};
const stage = {
  id: "st1",
  competitionId: "c1",
  name: "Regular season",
  stageType: "ROUND_ROBIN",
  sortOrder: 1,
  promotionSpots: 1,
  relegationSpots: 1,
};
const teams = [
  { id: "t1", name: "Enyimba FC" },
  { id: "t2", name: "Kano Pillars" },
];
const players = [{ id: "p1", firstName: "Chidi", lastName: "Okafor" }];
const initialStandings = () => [
  { id: "s1", teamId: "t1", position: 1, played: 1, won: 1, drawn: 0, lost: 0, goalsFor: 2, goalsAgainst: 0, goalDifference: 2, points: 3 },
  { id: "s2", teamId: "t2", position: 2, played: 1, won: 0, drawn: 0, lost: 1, goalsFor: 0, goalsAgainst: 2, goalDifference: -2, points: 0 },
];

describe("LeaguePage realtime (FP-70)", () => {
  beforeEach(() => {
    graphqlRequest.mockReset();
    subscriptions = [];
  });

  it("subscribes to the stage and re-reads standings when an update arrives", async () => {
    mockGraphqlByOperation(graphqlRequest, {
      Competition: { competition },
      Competitions: { competitions: list([competition]) },
      Stages: { stages: list([stage]) },
      Teams: { teams: list(teams) },
      Players: { players: list(players) },
      Standings: () => ({ standings: initialStandings() }),
      NewsList: { news: list([]) },
      TopScorers: { topScorers: [] },
      TopMinutesPlayers: { topMinutesPlayers: [] },
      TopAssists: { topAssists: [] },
      TeamForm: () => ({ teamForm: { teamId: "t1", form: "", results: [] } }),
    });

    render(<LeaguePage />);
    expect(await screen.findByText("Enyimba FC")).toBeInTheDocument();

    await waitFor(() =>
      expect(standingsSubscription()).toMatchObject({
        variables: { stageId: "st1" },
        options: { enabled: true },
      }),
    );

    // Simulate a newer read model after a match finished and notify the page.
    const subscriber = standingsSubscription();
    act(() => {
      subscriber.options.onNext({
        standingsUpdated: { stageId: "st1", competitionId: "c1" },
      });
    });

    await waitFor(() => {
      const calls = graphqlRequest.mock.calls.filter((c) => c[0].includes("query Standings"));
      expect(calls.length).toBeGreaterThan(1);
    });

    expect(screen.getByRole("status")).toHaveTextContent(/Live/);
    expect(screen.getByText(/updated now/)).toBeInTheDocument();
    expect(screen.getByTestId("standings-card").style.boxShadow).toContain("var(--green)");
  });

  it("does not fall back to the demo table when a real competition has no standings yet", async () => {
    mockGraphqlByOperation(graphqlRequest, {
      Competition: { competition },
      Competitions: { competitions: list([competition]) },
      Stages: { stages: list([stage]) },
      Teams: { teams: list(teams) },
      Players: { players: list(players) },
      Standings: { standings: [] },
      NewsList: { news: list([]) },
      TopScorers: { topScorers: [] },
      TopMinutesPlayers: { topMinutesPlayers: [] },
      TopAssists: { topAssists: [] },
    });

    const { container } = render(<LeaguePage />);

    await waitFor(() =>
      expect(container.querySelector(".wrap > div:first-child")).toHaveTextContent("NPFL"),
    );
    expect(screen.queryByText("Canon Yaoundé")).not.toBeInTheDocument();
    await waitFor(() =>
      expect(standingsSubscription()).toMatchObject({ options: { enabled: true } }),
    );
  });
});