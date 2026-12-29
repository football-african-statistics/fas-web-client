import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, within, userEvent } from "../../../test/test-utils";
import NationalPlayersPage from "./NationalPlayersPage";
import NationalCoachesPage from "./NationalCoachesPage";
import RefereesDirectoryPage from "../../directories/pages/RefereesDirectoryPage";
import { coachOfTeam } from "../data/teams";
import { isFifaReferee } from "../../directories/data/refereeProfile";

beforeEach(() => {
  vi.stubGlobal("fetch", vi.fn(() => Promise.resolve({ ok: false, status: 500, json: () => Promise.resolve({}) })));
});
afterEach(() => vi.unstubAllGlobals());

describe("International players", () => {
  it("lists the call-ups of every national team, filterable by team and where they play", async () => {
    const user = userEvent.setup();
    render(<NationalPlayersPage />, { route: "/international-players" });
    const link = await screen.findByRole("link", { name: /Achraf Hakimi/ }, { timeout: 45000 });
    expect(link).toHaveAttribute("href", "/national-teams/MA/player/achraf-hakimi");
    await user.selectOptions(screen.getByLabelText("National team"), "EG");
    await user.selectOptions(screen.getByLabelText("Plays in"), "africa");
    expect(screen.queryByRole("link", { name: /Achraf Hakimi/ })).not.toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: /Mostafa Shobeir/ }).length).toBeGreaterThan(0);
    expect(screen.queryByRole("link", { name: /Mohamed Abdelmonem/ })).not.toBeInTheDocument(); // juega en Francia
  }, 60000);
});

describe("National team coaches", () => {
  it("cleans the source value: vacant, N/A and interim", () => {
    expect(coachOfTeam({ coach: "Vacant" })).toBeNull();
    expect(coachOfTeam({ coach: "N/A" })).toBeNull();
    expect(coachOfTeam({ coach: "Mohamed Meraneh Hassan (interim)" })).toEqual({ name: "Mohamed Meraneh Hassan", interim: true });
  });

  it("lists each national team with its coach and links to the team page", async () => {
    const user = userEvent.setup();
    render(<NationalCoachesPage />, { route: "/national-coaches" });
    const row = screen.getByRole("link", { name: /Senegal/ }).closest("tr");
    expect(row).toHaveTextContent("Patrick Vieira");
    expect(within(row).getByRole("link")).toHaveAttribute("href", "/national-teams/SN");
    await user.click(screen.getByRole("tab", { name: "Women's national team" }));
    expect(screen.getByRole("link", { name: /South Africa/ }).closest("tr")).toHaveTextContent("Desiree Ellis");
  });
});

describe("FIFA and non-FIFA referees", () => {
  it("recognises names on the FIFA list", () => {
    expect(isFifaReferee("Bamlak Tessema")).toBe(true);
    expect(isFifaReferee("Abubakar Abdullahi")).toBe(true);
    expect(isFifaReferee("Juan Nadie Inventado")).toBe(false);
    expect(isFifaReferee("Tessema")).toBe(false);
  });

  it("renders the FIFA and non-FIFA referee pages without demo referees", () => {
    const { unmount } = render(<RefereesDirectoryPage />, { route: "/referees?type=fifa" });
    expect(screen.getByText(/FIFA referees/, { selector: "div" })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Bamlak Tessema" })).not.toBeInTheDocument();
    unmount();
    render(<RefereesDirectoryPage />, { route: "/referees?type=national" });
    expect(screen.getByText(/Non-FIFA referees/, { selector: "div" })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Bamlak Tessema" })).not.toBeInTheDocument();
  });
});
