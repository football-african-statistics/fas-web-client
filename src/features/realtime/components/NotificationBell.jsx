import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useMyNotifications } from "../hooks/useMyNotifications";
import Icon from "../../../components/atoms/Icon";

const TYPES = [
  { key: "GOAL", label: "Goals" },
  { key: "RESULT", label: "Results" },
];

/** Campana de notificaciones in-app (FP-71). */
const NotificationBell = () => {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const { items, unreadCount, isConnected, markRead } = useMyNotifications({ limit: 20 });
  const unread = unreadCount;
  const toggleOpen = () => setOpen((value) => !value);

  const openNotification = (notification) => {
    if (!notification.readAt) markRead(notification.id);
  };

  return (
    <div style={{ position: "relative" }}>
      <button
        type="button"
        onClick={toggleOpen}
        aria-label={t("realtime.notifications", "Notifications")}
        style={{ position: "relative", background: "transparent", border: "none", cursor: "pointer", fontSize: 18, lineHeight: 1, padding: 4, color: "inherit" }}
      >
        <Icon name="bell" size={18} />
        {unread > 0 && (
          <span style={{ position: "absolute", top: -2, right: -2, minWidth: 16, height: 16, padding: "0 4px", borderRadius: 8, background: "var(--red)", color: "#fff", fontSize: "var(--fs-xs)", fontWeight: 800, display: "flex", alignItems: "center", justifyContent: "center" }}>
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>

      {open && (
        <div style={{ position: "absolute", right: 0, top: "calc(100% + 8px)", width: 320, background: "var(--card)", border: "1px solid var(--border)", borderRadius: 10, boxShadow: "0 12px 32px rgba(0,0,0,.4)", zIndex: 50, overflow: "hidden" }}>
          <div style={{ padding: "10px 14px", borderBottom: "1px solid var(--border)", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <strong style={{ fontSize: 13 }}>{t("realtime.notifications", "Notifications")}</strong>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 5, fontSize: "var(--fs-xs)", color: isConnected ? "var(--green)" : "var(--text3)" }}>
              <span style={{ width: 7, height: 7, borderRadius: "50%", background: isConnected ? "var(--green)" : "var(--text3)", display: "inline-block" }} />
              {isConnected ? "LIVE" : "OFFLINE"}
            </span>
          </div>

          <div style={{ maxHeight: 320, overflowY: "auto" }}>
            {items.length === 0 ? (
              <div style={{ padding: "18px 14px", fontSize: 12, color: "var(--text3)", textAlign: "center" }}>
                {t("realtime.empty", "No notifications yet.")}
              </div>
            ) : (
              items.map((notification) => (
                <button
                  key={notification.id}
                  type="button"
                  onClick={() => openNotification(notification)}
                  style={{ display: "block", width: "100%", textAlign: "left", padding: "9px 14px", border: "none", borderBottom: "1px solid var(--border)", background: notification.readAt ? "transparent" : "rgba(0,212,106,.07)", color: "inherit", cursor: "pointer" }}
                >
                  <div style={{ display: "flex", gap: 6, alignItems: "center", marginBottom: 3 }}>
                    <strong style={{ fontSize: 12 }}>{notification.title}</strong>
                    <span className="mn" style={{ fontSize: "var(--fs-xs)", color: "var(--text3)" }}>
                      {TYPES.find((type) => type.key === notification.type)?.label ?? notification.type}
                    </span>
                  </div>
                  <div style={{ fontSize: 12 }}>{notification.body}</div>
                  <div className="mn" style={{ fontSize: "var(--fs-xs)", color: "var(--text3)", marginTop: 2 }}>
                    {new Date(notification.createdAt).toLocaleTimeString()}
                  </div>
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default NotificationBell;