import { useNavigate, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import RecordDetail from "../../../components/molecules/RecordDetail";
import { Card, CardHead } from "../../../components/atoms/Card";
import Badge from "../../../components/atoms/Badge";
import { useTacticalAttribute, useAttributeScores, useCoaches } from "../hooks/useCoaching";
import { fullName } from "../../../lib/entityFormat";

/**
 * Detalle de un atributo táctico del catálogo (coachTacticalAttribute) y el
 * ranking de entrenadores por su puntuación vigente (isCurrent) en ese atributo.
 */
const TacticalAttributeDetailPage = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { id } = useParams();
  const attribute = useTacticalAttribute(id);
  const a = attribute.data;
  const scores = useAttributeScores({ page: 1, limit: 300 });
  const coaches = useCoaches({ page: 1, limit: 300 });

  const coachName = (cid) => fullName((coaches.data?.items ?? []).find((c) => c.id === cid)) || "—";
  const ranking = (scores.data?.items ?? [])
    .filter((s) => s.attributeId === id && s.isCurrent)
    .sort((x, y) => y.scoreValue - x.scoreValue);

  return (
    <RecordDetail
      loading={attribute.isLoading}
      notFound={!a}
      backTo="/coach"
      breadcrumb={[{ label: t("detail.coaches", "Coaches"), to: "/coach" }, { label: t("detail.tacticalAttributes", "Tactical attributes") }, { label: a?.displayName }]}
      eyebrow={t("detail.tacticalAttribute", "Tactical attribute")}
      title={`🎯 ${a?.displayName ?? ""}`}
      subtitle={a?.description || undefined}
      badges={a && (
        <>
          <Badge variant="blue">{a.code}</Badge>
          <Badge variant={a.isActive ? "green" : "dim"}>{a.isActive ? t("detail.active", "Active") : t("detail.inactive", "Inactive")}</Badge>
        </>
      )}
      rows={a ? [
        { k: t("detail.name", "Name"), v: a.displayName },
        { k: t("detail.code", "Code"), v: a.code },
        { k: t("detail.description", "Description"), v: a.description || "—" },
        { k: t("detail.status", "Status"), v: a.isActive ? t("detail.active", "Active") : t("detail.inactive", "Inactive") },
        { k: t("detail.ratedCoaches", "Rated coaches"), v: String(ranking.length) },
      ] : []}
    >
      <Card>
        <CardHead title={t("detail.ranking", "Coach ranking")} />
        <div style={{ padding: "4px 14px 10px" }}>
          {ranking.length === 0 && <div className="dash-empty">{t("detail.noRatings", "No current ratings for this attribute.")}</div>}
          {ranking.map((s, i) => (
            <div className="scorer-row" key={s.id} style={{ cursor: "pointer" }} onClick={() => navigate(`/coach-scores/${s.id}`)}>
              <div className={`sc-rank ${i === 0 ? "gold" : ""}`}>{i + 1}</div>
              <div className="sc-info"><div className="sc-name">{coachName(s.coachId)}</div></div>
              <div><div className="sc-goals">{s.scoreValue}</div><div className="sc-sub">/ 100</div></div>
            </div>
          ))}
        </div>
      </Card>
    </RecordDetail>
  );
};

export default TacticalAttributeDetailPage;
