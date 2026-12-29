import { useEffect, useMemo, useState } from "react";
import { useSelector } from "react-redux";
import { useTranslation } from "react-i18next";
import { favoritesOf, selectFavorites } from "../../../app/slices/dataSlice";
import DashboardTopbar from "../../dashboard/components/DashboardTopbar";
import DashSection from "../../dashboard/components/DashSection";
import { Card, CardBody } from "../../../components/atoms/Card";
import Badge from "../../../components/atoms/Badge";
import Icon from "../../../components/atoms/Icon";
import { useAuth } from "../../auth/hooks/useAuth";
import { useCompetitions } from "../../competitions/hooks/useCompetitions";
import { useAllTeams } from "../../teams/hooks/useTeams";
import { usePlayers } from "../../players/hooks/usePlayers";
import { fullName } from "../../../lib/entityFormat";
import { useMyNotifications } from "../hooks/useMyNotifications";
import {
  isTargetId,
  useNotificationPreferences,
} from "../hooks/useNotificationPreferences";

const TYPE_VARIANT = { GOAL: "green", RESULT: "blue" };
const TYPE_LABELS = [
  { key: "goalsEnabled", labelKey: "realtime.goals", fallback: "Goals" },
  { key: "resultsEnabled", labelKey: "realtime.results", fallback: "Results" },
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

  // Real entity catalogues so users pick names (never UUIDs) for their
  // notification targets.
  const competitions = useCompetitions({ page: 1, limit: 300 });
  const teams = useAllTeams();
  const players = usePlayers({ page: 1, limit: 500 });

  const [draft, setDraft] = useState({ leagueIds: "", clubIds: "", playerIds: "" });
  const [targetError, setTargetError] = useState(null);

  useEffect(() => {
    // Pull newly saved favourites into the persisted notification targets.
    // Manual targets are never removed and legacy route-only favourites are
    // ignored by this operation.
    syncFavorites(favorites).catch(() => undefined);
  }, [favorites, syncFavorites]);

  const targetConfigs = useMemo(() => [
    {
      key: "leagueIds",
      typeLabel: t("realtime.league", "League"),
      selectLabel: t("realtime.selectLeague", "Select a league"),
      loading: competitions.isLoading,
      options: (competitions.data?.items ?? []).map((competition) => ({
        id: competition.id,
        name: competition.name,
      })),
    },
    {
      key: "clubIds",
      typeLabel: t("realtime.club", "Club"),
      selectLabel: t("realtime.selectClub", "Select a club"),
      loading: teams.isLoading,
      options: (teams.data?.items ?? []).map((team) => ({
        id: team.id,
        name: team.name,
      })),
    },
    {
      key: "playerIds",
      typeLabel: t("realtime.player", "Player"),
      selectLabel: t("realtime.selectPlayer", "Select a player"),
      loading: players.isLoading,
      options: (players.data?.items ?? []).map((player) => ({
        id: player.id,
        name: fullName(player) || player.id,
      })),
    },
  ], [competitions.data, competitions.isLoading, players.data, players.isLoading, t, teams.data, teams.isLoading]);

  const targetNames = useMemo(() => {
    const names = {};
    for (const config of targetConfigs) {
      names[config.key] = new Map(config.options.map((option) => [option.id, option.name]));
    }
    return names;
  }, [targetConfigs]);

  const targets = useMemo(
    () => targetConfigs.flatMap((config) =>
      (preferences[config.key] ?? []).map((id) => ({
        key: config.key,
        typeLabel: config.typeLabel,
        id,
        name: targetNames[config.key]?.get(id) ?? id,
      })),
    ),
    [preferences, targetConfigs, targetNames],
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
    const id = (draft[key] ?? "").trim();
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

      <DashSection id="preferences" title={t("realtime.preferences", "Notification preferences")} icon="settings">
        <Card>
          <CardBody>
            {prefsLoading ? (
              <div className="dash-empty">{t("common.loading", "Loading…")}</div>
            ) : (
              <>
                <div style={{ display: "flex", gap: 16, flexWrap: "wrap", marginBottom: 10 }}>
                  {TYPE_LABELS.map(({ key, labelKey, fallback }) => (
                    <label key={key} style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 13, cursor: "pointer" }}>
                      <input
                        type="checkbox"
                        checked={Boolean(preferences[key])}
                        disabled={isSaving}
                        onChange={() => toggle(key)}
                      />
                      {t(labelKey, fallback)}
                    </label>
                  ))}
                </div>
                <p style={{ fontSize: 12, color: "var(--text3)", marginBottom: 14 }}>
                  {t("realtime.targetsHint", "Notifications follow your saved league, club and player targets.")}
                </p>

                <div style={{ display: "grid", gap: 10 }}>
                  {targetConfigs.map((config) => (
                    <div key={config.key} style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                      <label htmlFor={`target-${config.key}`} style={{ minWidth: 70, fontSize: 12 }}>
                        {config.typeLabel}
                      </label>
                      <select
                        id={`target-${config.key}`}
                        className="dash-select"
                        value={draft[config.key]}
                        disabled={isSaving || config.loading}
                        style={{ flex: 1, minWidth: 240 }}
                        onChange={(event) => setDraft((prev) => ({ ...prev, [config.key]: event.target.value }))}
                      >
                        <option value="">
                          {config.loading ? t("common.loading", "Loading…") : config.selectLabel}
                        </option>
                        {config.options.map((option) => (
                          <option key={option.id} value={option.id}>{option.name}</option>
                        ))}
                      </select>
                      <button
                        type="button"
                        className="dash-btn dash-btn-o"
                        disabled={isSaving || config.loading || !draft[config.key]}
                        onClick={() => addTarget(config.key)}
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
                    {targets.map(({ key, typeLabel, id, name }) => (
                      <Badge key={`${key}:${id}`} variant="blue">
                        {typeLabel}: {name}
                        <button
                          type="button"
                          aria-label={t("realtime.removeTarget", {
                            type: typeLabel,
                            name,
                            defaultValue: "Remove {{type}} {{name}}",
                          })}
                          onClick={() => removeTarget(key, id)}
                          style={{ marginLeft: 6, border: "none", background: "transparent", color: "inherit", cursor: "pointer", display: "inline-flex", alignItems: "center" }}
                        >
                          <Icon name="x" size={12} />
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

      <DashSection id="history" title={t("realtime.history", "Notification history")} icon="bell">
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
