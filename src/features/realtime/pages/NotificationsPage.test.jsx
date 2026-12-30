import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, userEvent, waitFor, within } from "../../../test/test-utils";
import NotificationsPage from "./NotificationsPage";
import { authState } from "../../auth/config/authState";
import { useNotificationPreferences } from "../hooks/useNotificationPreferences";
import { useMyNotifications } from "../hooks/useMyNotifications";

vi.mock("../hooks/useNotificationPreferences", async (orig) => ({
  ...(await orig()),
  useNotificationPreferences: vi.fn(),
}));
vi.mock("../hooks/useMyNotifications", () => ({
  useMyNotifications: vi.fn(),
}));
vi.mock("../../competitions/hooks/useCompetitions", () => ({
  useCompetitions: () => ({
    isLoading: false,
    data: { items: [{ id: "123e4567-e89b-42d3-a456-426614174000", name: "Premier League" }] },
  }),
}));
vi.mock("../../teams/hooks/useTeams", () => ({
  useAllTeams: () => ({
    isLoading: false,
    data: { items: [{ id: "123e4567-e89b-42d3-a456-426614174001", name: "Al Ahly" }] },
  }),
}));
vi.mock("../../players/hooks/usePlayers", () => ({
  usePlayers: () => ({
    isLoading: false,
    data: { items: [{ id: "123e4567-e89b-42d3-a456-426614174002", firstName: "Victor", lastName: "Osimhen" }] },
  }),
}));

const LEAGUE_ID = "123e4567-e89b-42d3-a456-426614174000";
const CLUB_ID = "123e4567-e89b-42d3-a456-426614174001";
const PLAYER_ID = "123e4567-e89b-42d3-a456-426614174002";

const PREFERENCES = {
  goalsEnabled: true,
  resultsEnabled: true,
  leagueIds: [],
  clubIds: [],
  playerIds: [],
};

const mockPreferences = (overrides = {}) => {
  const save = vi.fn(async (patch) => ({ ...PREFERENCES, ...patch }));
  const syncFavorites = vi.fn(async () => null);
  useNotificationPreferences.mockReturnValue({
    preferences: PREFERENCES,
    isLoading: false,
    isSaving: false,
    error: null,
    save,
    syncFavorites,
    ...overrides,
  });
  return save;
};

describe("NotificationsPage", () => {
  beforeEach(() => {
    useMyNotifications.mockReturnValue({
      items: [],
      unreadCount: 0,
      isLoading: false,
      error: null,
      markRead: vi.fn(),
    });
    mockPreferences();
  });

  it("adds and removes a target by name through the backend mutation", async () => {
    const save = mockPreferences();
    render(<NotificationsPage />, { preloadedState: authState("player") });
    await screen.findByText("Goals");

    const leagueSelect = screen.getByLabelText("League");
    await userEvent.selectOptions(leagueSelect, LEAGUE_ID);
    const leagueGroup = leagueSelect.parentElement;
    await userEvent.click(within(leagueGroup).getByRole("button", { name: "Add" }));
    await waitFor(() => expect(save).toHaveBeenCalledWith({ leagueIds: [LEAGUE_ID] }));

    useNotificationPreferences.mockReturnValue({
      preferences: { ...PREFERENCES, leagueIds: [LEAGUE_ID] },
      isLoading: false,
      isSaving: false,
      error: null,
      save,
      syncFavorites: vi.fn(async () => null),
    });
    render(<NotificationsPage />, { preloadedState: authState("player") });
    expect(await screen.findByText("League: Premier League")).toBeInTheDocument();
    const remove = await screen.findByRole("button", { name: "Remove League Premier League" });
    await userEvent.click(remove);
    await waitFor(() => expect(save).toHaveBeenCalledWith({ leagueIds: [] }));
  });

  it("lets the user pick clubs and players from their real names", async () => {
    const save = mockPreferences();
    render(<NotificationsPage />, { preloadedState: authState("player") });
    await screen.findByText("Goals");

    const clubSelect = screen.getByLabelText("Club");
    expect(within(clubSelect.parentElement).getByRole("button", { name: "Add" })).toBeDisabled();
    await userEvent.selectOptions(clubSelect, CLUB_ID);
    await userEvent.click(within(clubSelect.parentElement).getByRole("button", { name: "Add" }));
    await waitFor(() => expect(save).toHaveBeenCalledWith({ clubIds: [CLUB_ID] }));

    const playerSelect = screen.getByLabelText("Player");
    await userEvent.selectOptions(playerSelect, PLAYER_ID);
    await userEvent.click(within(playerSelect.parentElement).getByRole("button", { name: "Add" }));
    await waitFor(() => expect(save).toHaveBeenCalledWith({ playerIds: [PLAYER_ID] }));
  });

  it("persists notification type toggles", async () => {
    const save = mockPreferences();
    render(<NotificationsPage />, { preloadedState: authState("player") });
    await screen.findByText("Goals");
    await userEvent.click(screen.getByRole("checkbox", { name: "Results" }));
    await waitFor(() => expect(save).toHaveBeenCalledWith({ resultsEnabled: false }));
  });

  it("shows the followed-targets hint and subscribed entity names", async () => {
    mockPreferences({
      preferences: { ...PREFERENCES, clubIds: [CLUB_ID], playerIds: [PLAYER_ID] },
    });
    render(<NotificationsPage />, { preloadedState: authState("player") });
    expect(await screen.findByText("Club: Al Ahly")).toBeInTheDocument();
    expect(screen.getByText("Player: Victor Osimhen")).toBeInTheDocument();
    expect(screen.getByText(/saved league, club and player targets/i)).toBeInTheDocument();
  });
});
