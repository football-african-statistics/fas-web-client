import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "../../../test/test-utils";
import { mockGraphqlByOperation } from "../../../test/graphqlMock";

vi.mock("../../../lib/graphqlClient", async (orig) => ({
  ...(await orig()),
  graphqlRequest: vi.fn(),
}));
import { graphqlRequest } from "../../../lib/graphqlClient";
import CoachPage from "./CoachPage";

describe("CoachPage", () => {
  beforeEach(() => graphqlRequest.mockReset());

  it("shows a not-found message when there is no coach in the API (no demo)", async () => {
    mockGraphqlByOperation(graphqlRequest, { Coaches: { coaches: { items: [], meta: { total: 0, page: 1, limit: 100 } } } });
    render(<CoachPage />);
    expect(await screen.findByText(/Coach not found/i)).toBeInTheDocument();
    expect(screen.queryByText("Marc Brys")).not.toBeInTheDocument();
  });
});
