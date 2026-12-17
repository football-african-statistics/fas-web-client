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

  it("adds and removes a target through the backend mutation", async () => {
    const save = mockPreferences();
    const id = "123e4567-e89b-42d3-a456-426614174000";
    render(<NotificationsPage />, { preloadedState: authState("player") });
    await screen.findByText("Goals");

    const leagueInput = screen.getByLabelText("League ID");
    await userEvent.type(leagueInput, id);
    const leagueGroup = leagueInput.parentElement;
    await userEvent.click(within(leagueGroup).getByRole("button", { name: "Add" }));
    await waitFor(() => expect(save).toHaveBeenCalledWith({ leagueIds: [id] }));

    useNotificationPreferences.mockReturnValue({
      preferences: { ...PREFERENCES, leagueIds: [id] },
      isLoading: false,
      isSaving: false,
      error: null,
      save,
      syncFavorites: vi.fn(async () => null),
    });
    render(<NotificationsPage />, { preloadedState: authState("player") });
    const remove = await screen.findByRole("button", { name: `Remove League ${id}` });
    await userEvent.click(remove);
    await waitFor(() => expect(save).toHaveBeenCalledWith({ leagueIds: [] }));
  });

  it("rejects malformed target ids", async () => {
    render(<NotificationsPage />, { preloadedState: authState("player") });
    await screen.findByText("Goals");
    const clubInput = screen.getByLabelText("Club ID");
    await userEvent.type(clubInput, "not-a-uuid");
    await userEvent.click(within(clubInput.parentElement).getByRole("button", { name: "Add" }));
    expect(screen.getByRole("alert")).toHaveTextContent(/valid UUID/i);
  });

  it("persists notification type toggles", async () => {
    const save = mockPreferences();
    render(<NotificationsPage />, { preloadedState: authState("player") });
    await screen.findByText("Goals");
    await userEvent.click(screen.getByRole("checkbox", { name: "Results" }));
    await waitFor(() => expect(save).toHaveBeenCalledWith({ resultsEnabled: false }));
  });
});