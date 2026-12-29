import { useNavigate, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import RecordDetail from "../../../components/molecules/RecordDetail";
import { Card, CardHead } from "../../../components/atoms/Card";
import Badge from "../../../components/atoms/Badge";
import { useCoachHistory, useCoach, useCoachHistories } from "../hooks/useCoaching";
import { fullName } from "../../../lib/entityFormat";
import Icon from "../../../components/atoms/Icon";

const period = (h) => `${h.startYear}–${h.endYear ?? "present"}`;

/**
 * Detalle de una etapa en la carrera de un entrenador (coachHistory): equipo,
 * país, rol, periodo y logro, más el resto de etapas del mismo entrenador.
 */
const CoachHistoryDetailPage = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { id } = useParams();
  const history = useCoachHistory(id);
  const h = history.data;
  const coach = useCoach(h?.coachId).data;
  const allHistories = useCoachHistories({ page: 1, limit: 300 });
  const others = h
    ? (allHistories.data?.items ?? [])
      .filter((x) => x.coachId === h.coachId && x.id !== h.id)
      .sort((a, b) => b.startYear - a.startYear)
    : [];
  const coachName = coach ? fullName(coach) : "—";

  return (
    <RecordDetail
      loading={history.isLoading}
      notFound={!h}
      backTo="/coach"
      breadcrumb={[{ label: t("detail.coaches", "Coaches"), to: "/coach" }, { label: coachName }, { label: h?.teamName }]}
      eyebrow={t("detail.coachHistory", "Coach career")}
      title={`🧑‍💼 ${h?.teamName ?? ""}`}
      subtitle={`${coachName} · ${h ? period(h) : ""}`}
      badges={h && (
        <>
          <Badge variant="blue">{h.role}</Badge>
          {h.endYear ? null : <Badge variant="green">{t("detail.current", "Current")}</Badge>}
          {h.achievementBadge ? <Badge variant="gold"><Icon name="🏆" size={13} /> {h.achievementBadge}</Badge> : null}
        </>
      )}
      rows={h ? [
        { k: t("detail.coach", "Coach"), v: coachName },
        { k: t("detail.team", "Team"), v: h.teamName },
        { k: t("detail.country", "Country"), v: h.countryCode },
        { k: t("detail.role", "Role"), v: h.role },
        { k: t("detail.period", "Period"), v: period(h) },
        { k: t("detail.achievement", "Achievement"), v: h.achievementBadge || "—", vClassName: h.achievementBadge ? "gold" : undefined },
        { k: t("detail.registered", "Registered"), v: String(h.createdAt).slice(0, 10) },
      ] : []}
    >
      <Card>
        <CardHead title={t("detail.otherStints", "Other stints")} right={<Badge variant="green">{others.length}</Badge>} />
        <div>
          {others.length === 0 && <div className="dash-empty">{t("detail.noOtherStints", "No other stints recorded.")}</div>}
          {others.map((o) => (
            <div
              key={o.id}
              onClick={() => navigate(`/coach-history/${o.id}`)}
              style={{ cursor: "pointer", padding: "10px 14px", borderBottom: "1px solid var(--border)", display: "flex", justifyContent: "space-between" }}
            >
              <div>
                <div style={{ fontSize: 12, fontWeight: 700 }}>{o.teamName}</div>
                <div style={{ fontSize: "var(--fs-xs)", color: "var(--text3)" }}>{o.role} · {o.countryCode}</div>
              </div>
              <span className="mn" style={{ fontSize: 12 }}>{period(o)}</span>
            </div>
          ))}
        </div>
      </Card>
    </RecordDetail>
  );
};

export default CoachHistoryDetailPage;
