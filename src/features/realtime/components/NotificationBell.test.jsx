import { describe, it, expect, vi, beforeEach } from "vitest";
import { Routes, Route } from "react-router-dom";
import { render, screen, userEvent } from "../../../test/test-utils";
import NotificationBell from "./NotificationBell";
import { authState } from "../../auth/config/authState";
import { useMyNotifications } from "../hooks/useMyNotifications";

vi.mock("../hooks/useMyNotifications", () => ({
  useMyNotifications: vi.fn(),
}));

const notification = {
  id: "n-1",
  type: "GOAL",
  title: "Goal",
  body: "Goal for Al Ahly · 55'",
  data: {},
  readAt: null,
  createdAt: "2026-12-17T10:00:00.000Z",
};

const readMock = vi.fn();

describe("NotificationBell", () => {
  beforeEach(() => {
    readMock.mockClear();
    useMyNotifications.mockReturnValue({
      items: [notification],
      unreadCount: 1,
      isLoading: false,
      error: null,
      isConnected: true,
      markRead: readMock,
    });
  });

  it("shows unread count, connection state and notifications", async () => {
    render(<NotificationBell />, { preloadedState: authState("player") });
    const bell = screen.getByRole("button", { name: "Notifications" });
    expect(screen.getByText("1")).toBeInTheDocument();
    await userEvent.click(bell);
    expect(screen.getByText("Goal for Al Ahly · 55'")).toBeInTheDocument();
    expect(screen.getByText("LIVE")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "View all notifications" })).toHaveAttribute(
      "href",
      "/dashboard/notifications",
    );
  });

  it("marks a notification as read when opened", async () => {
    render(<NotificationBell />, { preloadedState: authState("player") });
    await userEvent.click(screen.getByRole("button", { name: "Notifications" }));
    await userEvent.click(await screen.findByText("Goal for Al Ahly · 55'"));
    expect(readMock).toHaveBeenCalledWith("n-1");
  });

  it("opens the linked match when the notification belongs to one", async () => {
    useMyNotifications.mockReturnValue({
      items: [{ ...notification, data: { matchId: "match-1" } }],
      unreadCount: 1,
      isLoading: false,
      error: null,
      isConnected: true,
      markRead: readMock,
    });
    render(
      <Routes>
        <Route path="/" element={<NotificationBell />} />
        <Route path="/match/:id" element={<p>Match page</p>} />
      </Routes>,
      { preloadedState: authState("player") },
    );
    await userEvent.click(screen.getByRole("button", { name: "Notifications" }));
    await userEvent.click(await screen.findByText("Goal for Al Ahly · 55'"));
    expect(readMock).toHaveBeenCalledWith("n-1");
    expect(screen.getByText("Match page")).toBeInTheDocument();
  });

  it("stays hidden for signed-out visitors", () => {
    render(<NotificationBell />, { preloadedState: authState(null) });
    expect(screen.queryByRole("button", { name: "Notifications" })).not.toBeInTheDocument();
  });
});
