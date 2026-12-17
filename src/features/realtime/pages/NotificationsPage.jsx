import { useEffect, useMemo, useState } from "react";
import { useSelector } from "react-redux";
import { useTranslation } from "react-i18next";
import { favoritesOf, selectFavorites } from "../../../app/slices/dataSlice";
import DashboardTopbar from "../../dashboard/components/DashboardTopbar";
import DashSection from "../../dashboard/components/DashSection";
import { Card, CardBody } from "../../../components/atoms/Card";
import Badge from "../../../components/atoms/Badge";
import { useAuth } from "../../auth/hooks/useAuth";
import { useMyNotifications } from "../hooks/useMyNotifications";
import {
  isTargetId,
  useNotificationPreferences,
} from "../hooks/useNotificationPreferences";

const TYPE_VARIANT = { GOAL: "green", RESULT: "blue" };
const TYPE_LABELS = [
  { key: "goalsEnabled", label: "Goals" },
  { key: "resultsEnabled", label: "Results" },
];
const TARGETS = [
  { key: "leagueIds", label: "League" },
  { key: "clubIds", label: "Club" },
  { key: "playerIds", label: "Player" },
];

/** FP-71: centro de notificaciones in-app y preferencias persistidas. */
const NotificationsPage = () => {
  const { t } = useTranslation();
  const { user } = useAuth();
  const allFavorites = useSelector(selectFavorites);
  // favoritesForUser returns a filtered array; memoizing by the source list
  // and email keeps the reference stable across renders. Without this, the
  // sync effect would run on every render and could trigger extra writes.
  const favorites = useMemo(
    () => favoritesOf(allFavorites, user?.email),
    [allFavorites, user?.email],
  );
  const { items, unreadCount, isLoading, error, markRead } = useMyNotifications({ limit: 50 });
  const {
    preferences,
    isLoading: prefsLoading,
    isSaving,
    error: prefsError,
    save,
    syncFavorites,
  } = useNotificationPreferences({ favorites });

  const [draft, setDraft] = useState({ leagueIds: "", clubIds: "", playerIds: "" });
  const [targetError, setTargetError] = useState(null);

  useEffect(() => {
    // Pull newly saved favorites into the persisted notification targets.
    // Manual targets are never removed and legacy route-only favorites are
    // ignored by this operation.
    syncFavorites(favorites).catch(() => undefined);
  }, [favorites, syncFavorites]);

  const targets = useMemo(
    () => TARGETS.flatMap(({ key, label }) =>
      (preferences[key] ?? []).map((id) => ({ key, label, id })),
    ),
    [preferences],
  );

  const toggle = async (key) => {
    setTargetError(null);
    try {
      await save({ [key]: !preferences[key] });
    } catch (e) {
      setTargetError(e.message);
    }
  };

  const addTarget = async (key) => {
    const id = draft[key].trim();
    if (!isTargetId(id)) {
      setTargetError(t("realtime.invalidTarget", "Enter a valid UUID."));
      return;
    }
    setTargetError(null);
    const current = preferences[key] ?? [];
    if (current.includes(id)) return;
    try {
      await save({ [key]: [...current, id] });
      setDraft((prev) => ({ ...prev, [key]: "" }));
    } catch (e) {
      setTargetError(e.message);
    }
  };

  const removeTarget = async (key, id) => {
    setTargetError(null);
    try {
      await save({ [key]: (preferences[key] ?? []).filter((target) => target !== id) });
    } catch (e) {
      setTargetError(e.message);
    }
  };

  return (
    <>
      <DashboardTopbar title={t("realtime.notifications", "Notifications")} subtitle={user?.email} />

      <DashSection id="preferences" title={t("realtime.preferences", "Notification preferences")} icon="⚙️">
        <Card>
          <CardBody>
            {prefsLoading ? (
              <div className="dash-empty">{t("common.loading", "Loading…")}</div>
            ) : (
              <>
                <div style={{ display: "flex", gap: 16, flexWrap: "wrap", marginBottom: 14 }}>
                  {TYPE_LABELS.map(({ key, label }) => (
                    <label key={key} style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 13, cursor: "pointer" }}>
                      <input
                        type="checkbox"
                        checked={Boolean(preferences[key])}
                        disabled={isSaving}
                        onChange={() => toggle(key)}
                      />
                      {label}
                    </label>
                  ))}
                </div>

                <div style={{ display: "grid", gap: 8 }}>
                  {TARGETS.map(({ key, label }) => (
                    <div key={key} style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                      <label htmlFor={`target-${key}`} style={{ minWidth: 70, fontSize: 12 }}>{label} ID</label>
                      <input
                        id={`target-${key}`}
                        className="dash-input"
                        value={draft[key]}
                        placeholder="00000000-0000-0000-0000-000000000000"
                        style={{ flex: 1, minWidth: 240 }}
                        onChange={(event) => setDraft((prev) => ({ ...prev, [key]: event.target.value }))}
                      />
                      <button
                        type="button"
                        className="dash-btn dash-btn-o"
                        disabled={isSaving}
                        onClick={() => addTarget(key)}
                      >
                        {t("actions.add", "Add")}
                      </button>
                    </div>
                  ))}
                </div>

                {targetError && (
                  <div role="alert" style={{ marginTop: 10, color: "var(--red)", fontSize: 12 }}>{targetError}</div>
                )}
                {prefsError && !targetError && (
                  <div role="alert" style={{ marginTop: 10, color: "var(--red)", fontSize: 12 }}>{prefsError.message}</div>
                )}

                {targets.length > 0 && (
                  <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 12 }}>
                    {targets.map(({ key, label, id }) => (
                      <Badge key={`${key}:${id}`} variant="blue">
                        {label}: {id}
                        <button
                          type="button"
                          aria-label={`Remove ${label} ${id}`}
                          onClick={() => removeTarget(key, id)}
                          style={{ marginLeft: 6, border: "none", background: "transparent", color: "inherit", cursor: "pointer" }}
                        >
                          ×
                        </button>
                      </Badge>
                    ))}
                  </div>
                )}
              </>
            )}
          </CardBody>
        </Card>
      </DashSection>

      <DashSection id="history" title={t("realtime.history", "Notification history")} icon="🔔">
        <Card>
          {isLoading ? (
            <div className="dash-empty" style={{ padding: 20 }}>{t("common.loading", "Loading…")}</div>
          ) : error ? (
            <div className="dash-empty" style={{ padding: 20, color: "var(--red)" }}>{error.message}</div>
          ) : items.length === 0 ? (
            <div className="dash-empty" style={{ padding: 20 }}>
              {t("realtime.empty", "No notifications yet.")}
            </div>
          ) : (
            items.map((notification) => (
              <button
                key={notification.id}
                type="button"
                onClick={() => !notification.readAt && markRead(notification.id)}
                style={{ display: "flex", width: "100%", alignItems: "center", gap: 10, padding: "10px 14px", border: "none", borderBottom: "1px solid var(--border)", background: notification.readAt ? "transparent" : "rgba(0,212,106,.07)", color: "inherit", textAlign: "left", cursor: "pointer" }}
              >
                <Badge variant={TYPE_VARIANT[notification.type] ?? "dim"}>{notification.type}</Badge>
                <span style={{ flex: 1, fontSize: 13 }}>
                  <strong>{notification.title}</strong> — {notification.body}
                </span>
                <span className="mn" style={{ fontSize: "var(--fs-xs)", color: "var(--text3)" }}>
                  {new Date(notification.createdAt).toLocaleString()}
                </span>
              </button>
            ))
          )}
        </Card>
      </DashSection>

      {unreadCount > 0 && (
        <div className="mn" style={{ marginTop: 12, fontSize: 12, color: "var(--text3)" }}>
          {t("realtime.unread", "{{count}} unread", { count: unreadCount })}
        </div>
      )}
    </>
  );
};

export default NotificationsPage;