import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "../../../test/test-utils";
import { mockGraphqlByOperation } from "../../../test/graphqlMock";

vi.mock("../../../lib/graphqlClient", async (orig) => ({
  ...(await orig()),
  graphqlRequest: vi.fn(),
}));
import { graphqlRequest } from "../../../lib/graphqlClient";
import SearchPage from "./SearchPage";

const API = {
  Search: {
    search: {
      players: [{ id: "p1", firstName: "Stephen", lastName: "Adeyemi" }],
      teams: [{ id: "t1", name: "Enyimba FC", isNationalTeam: false }, { id: "t2", name: "Nigeria", isNationalTeam: true }],
      coaches: [{ id: "c1", firstName: "Finidi", lastName: "George" }],
    },
  },
  CompetitionsSearch: { competitionsSearch: [{ id: "comp1", name: "Nigeria Premier Football League" }] },
};

describe("SearchPage", () => {
  beforeEach(() => {
    graphqlRequest.mockReset();
    mockGraphqlByOperation(graphqlRequest, API);
  });

  it("does not search for terms shorter than 2 characters", () => {
    render(<SearchPage />, { route: "/search?q=e" });
    expect(graphqlRequest.mock.calls.some((c) => c[0].includes("query Search"))).toBe(false);
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("finds a squad player by exact name and links to the same profile as the club page", async () => {
    render(<SearchPage />, { route: "/search?q=Solomon%20Agbasi" });
    const link = await screen.findByRole("link", { name: /^Solomon Agbasi/ }, { timeout: 15000 }); // carga todas las plantillas
    expect(link).toHaveAttribute("href", "/country/ghana/club/hearts-of-oak/player/solomon-agbasi");
  }, 20000);

  it("finds a country without typing its accents and links to the country page", async () => {
    render(<SearchPage />, { route: "/search?q=cote" });
    const links = await screen.findAllByRole("link", { name: /^Côte d.Ivoire/ });
    expect(links.map((a) => a.getAttribute("href"))).toContain("/country/ivory-coast");
  });

  it("puts the exact club name first and links to its country page", async () => {
    render(<SearchPage />, { route: "/search?q=hearts%20of%20oak" });
    const link = await screen.findByRole("link", { name: /^Hearts of Oak/ });
    expect(link).toHaveAttribute("href", "/country/ghana/club/hearts-of-oak");
  });

  it("adds the API results to their groups, linking to each profile", async () => {
    render(<SearchPage />, { route: "/search?q=en" });

    expect(await screen.findByRole("link", { name: "Stephen Adeyemi" })).toHaveAttribute("href", "/player/p1");
    expect(screen.getByRole("link", { name: "Enyimba FC" })).toHaveAttribute("href", "/club?team=t1");
    expect(screen.getByRole("link", { name: "Nigeria" })).toHaveAttribute("href", "/national-squad/t2");
    expect(screen.getByRole("link", { name: "Finidi George" })).toHaveAttribute("href", "/coach?coach=c1");
    expect(await screen.findByRole("link", { name: "Nigeria Premier Football League" })).toHaveAttribute("href", "/league/comp1");

    await waitFor(() => {
      const call = graphqlRequest.mock.calls.find((c) => c[0].includes("query Search"));
      expect(call[1]).toEqual({ query: "en", limit: 10 });
    });
  });
});
