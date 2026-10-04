import { useNavigate, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import RecordDetail from "../../../components/molecules/RecordDetail";
import { Card, CardHead, CardBody } from "../../../components/atoms/Card";
import Badge from "../../../components/atoms/Badge";
import { useMatchEvent, useMatch } from "../hooks/useMatches";
import { useMatchContext } from "../hooks/useMatchContext";
import { usePlayerLookup } from "../../competitions/hooks/useEntityLookup";
import { fullName } from "../../../lib/entityFormat";

const EVENT_META = {
  GOAL: { icon: "⚽", label: "Goal", variant: "green", secondary: "Assist" },
  PENALTY: { icon: "⚽", label: "Penalty goal", variant: "green", secondary: "Fouled player" },
  OWN_GOAL: { icon: "⚽", label: "Own goal", variant: "red", secondary: "Related player" },
  YELLOW_CARD: { icon: "🟨", label: "Yellow card", variant: "gold", secondary: "Related player" },
  RED_CARD: { icon: "🟥", label: "Red card", variant: "red", secondary: "Related player" },
  SUBSTITUTION: { icon: "🔁", label: "Substitution", variant: "blue", secondary: "Player in" },
};

/**
 * Detalle de un evento de partido (matchEvent): tipo, minuto, equipo,
 * jugador principal y secundario (asistente / jugador que entra), notas y el
 * partido al que pertenece, con enlace a su ficha.
 */
const MatchEventDetailPage = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { id } = useParams();
  const event = useMatchEvent(id);
  const e = event.data;
  const match = useMatch(e?.matchId).data;
  const ctx = useMatchContext();
  const player = usePlayerLookup();

  const meta = EVENT_META[e?.eventType] ?? { icon: "📝", label: e?.eventType, variant: "dim", secondary: "Related player" };
  const minute = e ? (e.addedTime ? `${e.minute}+${e.addedTime}'` : `${e.minute}'`) : "";
  const matchLabel = match ? `${ctx.teamName(match.homeTeamId) ?? "—"} vs ${ctx.teamName(match.awayTeamId) ?? "—"}` : "—";
  const playerRow = (label, pid) => ({
    k: label,
    v: pid ? fullName(player(pid)) || "—" : "—",
    vClassName: pid ? "blue" : undefined,
    vStyle: pid ? { cursor: "pointer" } : undefined,
    onClick: pid ? () => navigate(`/player/${pid}`) : undefined,
  });

  return (
    <RecordDetail
      loading={event.isLoading}
      notFound={!e}
      backTo="/matches"
      breadcrumb={[{ label: "Match Center", to: "/matches" }, { label: matchLabel, to: e ? `/match/${e.matchId}` : undefined }, { label: `${meta.label} ${minute}` }]}
      eyebrow={t("detail.matchEvent", "Match event")}
      title={`${meta.icon} ${meta.label} · ${minute}`}
      subtitle={matchLabel}
      badges={e && (
        <>
          <Badge variant={meta.variant}>{e.eventType}</Badge>
          <Badge variant="blue">{ctx.teamName(e.teamId) ?? "—"}</Badge>
        </>
      )}
      rows={e ? [
        {
          k: t("detail.match", "Match"),
          v: matchLabel,
          vClassName: "blue",
          vStyle: { cursor: "pointer" },
          onClick: () => navigate(`/match/${e.matchId}`),
        },
        { k: t("detail.minute", "Minute"), v: minute },
        { k: t("detail.team", "Team"), v: ctx.teamName(e.teamId) ?? "—" },
        playerRow(t("detail.player", "Player"), e.playerId),
        playerRow(meta.secondary, e.secondaryPlayerId),
        { k: t("detail.recorded", "Recorded"), v: String(e.createdAt).slice(0, 16).replace("T", " ") },
      ] : []}
    >
      <Card>
        <CardHead title={t("detail.notes", "Notes")} />
        <CardBody>
          {e?.notes
            ? <div style={{ fontSize: 13, color: "var(--text2)", whiteSpace: "pre-wrap" }}>{e.notes}</div>
            : <div className="dash-empty">{t("detail.noNotes", "No notes for this event.")}</div>}
        </CardBody>
      </Card>
    </RecordDetail>
  );
};

export default MatchEventDetailPage;
