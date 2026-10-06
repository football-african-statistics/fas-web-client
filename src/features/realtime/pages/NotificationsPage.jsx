import { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { useTranslation } from "react-i18next";
import DashboardTopbar from "../../dashboard/components/DashboardTopbar";
import DashSection from "../../dashboard/components/DashSection";
import { Card, CardBody } from "../../../components/atoms/Card";
import Badge from "../../../components/atoms/Badge";
import { useAuth } from "../../auth/hooks/useAuth";
import { favoritesForUser } from "../../../app/slices/dataSlice";
import { subscribeLiveFeed } from "../services/liveFeed";

const TYPE_VARIANT = { goal: "green", result: "blue", transfer: "gold" };

/** Centro de notificaciones — histórico en vivo del flujo de eventos + resumen
 *  de lo que el usuario sigue. Mock (liveFeed + favoritos). */
const NotificationsPage = () => {
  const { t } = useTranslation();
  const { user } = useAuth();
  const favorites = useSelector((s) => favoritesForUser(s, user?.email));
  const [events, setEvents] = useState([]);

  useEffect(() => subscribeLiveFeed((ev) => setEvents((cur) => [ev, ...cur].slice(0, 50))), []);

  return (
    <>
      <DashboardTopbar title={t("realtime.notifications", "Notifications")} subtitle={user?.email} />

      <DashSection id="following" title={t("favorites.following", "You follow")} icon="⭐">
        <Card><CardBody>
          {favorites.length === 0
            ? <div className="dash-empty">You aren't following anything yet.</div>
            : <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>{favorites.map((f) => <Badge key={f.id} variant="blue">{f.label}</Badge>)}</div>}
        </CardBody></Card>
      </DashSection>

      <DashSection id="feed" title={t("realtime.liveFeed", "Live feed")} icon="🔔">
        <Card>
          {events.length === 0 ? (
            <div className="dash-empty" style={{ padding: 20 }}>Waiting for live events…</div>
          ) : (
            events.map((ev) => (
              <div key={ev.id} style={{ padding: "10px 14px", borderBottom: "1px solid var(--border)", display: "flex", alignItems: "center", gap: 10 }}>
                <Badge variant={TYPE_VARIANT[ev.type]}>{ev.type}</Badge>
                <span style={{ flex: 1, fontSize: 13 }}>{ev.text}</span>
                <span className="mn" style={{ fontSize: "var(--fs-xs)", color: "var(--text3)" }}>{new Date(ev.at).toLocaleTimeString()}</span>
              </div>
            ))
          )}
        </Card>
      </DashSection>
    </>
  );
};

export default NotificationsPage;
