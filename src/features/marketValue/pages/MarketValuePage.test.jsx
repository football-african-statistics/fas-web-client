import { render, screen } from "../../../test/test-utils";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { mockGraphqlByOperation, list } from "../../../test/graphqlMock";

vi.mock("../../../lib/graphqlClient", async (orig) => ({
  ...(await orig()),
  graphqlRequest: vi.fn(),
}));
import { graphqlRequest } from "../../../lib/graphqlClient";
import MarketValuePage from "./MarketValuePage";

describe("MarketValuePage", () => {
  beforeEach(() => {
    graphqlRequest.mockReset();
    mockGraphqlByOperation(graphqlRequest, {});
  });

  it("renders the hero title", () => {
    render(<MarketValuePage />);
    expect(screen.getByText(/Market Value Rankings/)).toBeInTheDocument();
  });

  it("renders the most valuable players card", () => {
    render(<MarketValuePage />);
    expect(screen.getByText(/Most Valuable African Players/)).toBeInTheDocument();
    expect(screen.getByText("Victor Osimhen")).toBeInTheDocument();
  });

  it("ranks real players and keeps the value trends as demo data", async () => {
    mockGraphqlByOperation(graphqlRequest, {
      Players: { players: list([
        { id: "p1", firstName: "Chidi", lastName: "Okafor", position: "FORWARD", teamId: "eny", marketValue: 1500000 },
      ]) },
      Teams: { teams: list([{ id: "eny", name: "Enyimba FC" }]) },
    });
    render(<MarketValuePage />);
    expect(await screen.findByText("Chidi Okafor")).toBeInTheDocument();
    const trends = screen.getByText("Value trends").closest(".card");
    expect(trends).toHaveTextContent("Demo data");
    expect(trends).toHaveTextContent("Victor Osimhen");
    expect(screen.getByText("Chidi Okafor").closest(".card")).not.toHaveTextContent("Demo data");
  });
});
