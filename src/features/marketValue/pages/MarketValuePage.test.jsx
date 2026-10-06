import { render, screen, waitFor } from "../../../test/test-utils";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { mockGraphqlByOperation, list } from "../../../test/graphqlMock";

vi.mock("../../../lib/graphqlClient", async (orig) => ({
  ...(await orig()),
  graphqlRequest: vi.fn(),
}));
import { graphqlRequest } from "../../../lib/graphqlClient";
import MarketValuePage from "./MarketValuePage";
import { loadValuedPlayers } from "../data/marketValue";
import { formatEuros } from "../../country/data/clubProfile";

describe("market value data", () => {
  it("ranks league squads and internationals abroad, linked to their pages", async () => {
    const all = await loadValuedPlayers();
    expect(all.length).toBeGreaterThan(3000);
    expect(all.some((p) => p.abroad) && all.some((p) => !p.abroad)).toBe(true);
    for (let i = 1; i < 50; i++) expect(all[i - 1].value).toBeGreaterThanOrEqual(all[i].value);
    expect(all.find((p) => p.abroad).path).toMatch(/^\/national-teams\/[A-Z]{2}\/player\//);
    expect(all.find((p) => !p.abroad).path).toMatch(/^\/country\/[a-z-]+\/club\/[a-z0-9-]+\/player\//);
    expect(formatEuros(7_082_100_000)).toBe("€7.08B");
  }, 60000);
});

describe("MarketValuePage", () => {
  beforeEach(() => {
    graphqlRequest.mockReset();
    mockGraphqlByOperation(graphqlRequest, {});
  });

  it("shows the header and the top 20 linked to the players", async () => {
    render(<MarketValuePage />);
    expect(screen.getByText("Market value", { selector: ".ch-name" })).toBeInTheDocument();
    await waitFor(() => expect(document.querySelectorAll(".mv-row").length).toBe(20), { timeout: 15000 });
    expect(document.querySelector(".mv-row").getAttribute("href")).toMatch(/\/player\//);
  }, 20000);

  it("puts the API ranking first when the backend has valued players", async () => {
    mockGraphqlByOperation(graphqlRequest, {
      Players: { players: list([{ id: "p1", firstName: "Chidi", lastName: "Okafor", position: "FORWARD", teamId: "eny", marketValue: 1500000 }]) },
      Teams: { teams: list([{ id: "eny", name: "Enyimba FC" }]) },
    });
    render(<MarketValuePage />);
    expect(await screen.findByText("Chidi Okafor", {}, { timeout: 15000 })).toBeInTheDocument();
    expect(screen.getByText("Chidi Okafor").closest("a")).toHaveAttribute("href", "/player/p1");
  }, 20000);
});
