import { useNavigate, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import RecordDetail from "../../../components/molecules/RecordDetail";
import { Card, CardHead, CardBody } from "../../../components/atoms/Card";
import Badge from "../../../components/atoms/Badge";
import { useAttributeScore, useCoach, useTacticalAttribute, useAttributeScores } from "../hooks/useCoaching";
import { fullName } from "../../../lib/entityFormat";
import { toDateInput } from "../../../lib/dateTime";

/**
 * Detalle de una puntuación de atributo táctico de un entrenador
 * (coachAttributeScore, escala 0-100): entrenador, atributo, valor, fecha de
 * evaluación y evolución histórica de ese atributo para el mismo entrenador.
 */
const AttributeScoreDetailPage = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { id } = useParams();
  const score = useAttributeScore(id);
  const s = score.data;
  const coach = useCoach(s?.coachId).data;
  const attribute = useTacticalAttribute(s?.attributeId).data;
  const allScores = useAttributeScores({ page: 1, limit: 300 });

  const coachName = coach ? fullName(coach) : "—";
  const attrName = attribute?.displayName ?? "—";
  const evolution = s
    ? (allScores.data?.items ?? [])
      .filter((x) => x.coachId === s.coachId && x.attributeId === s.attributeId)
      .sort((a, b) => String(b.evaluationDate).localeCompare(String(a.evaluationDate)))
    : [];

  return (
    <RecordDetail
      loading={score.isLoading}
      notFound={!s}
      backTo="/coach"
      breadcrumb={[{ label: t("detail.coaches", "Coaches"), to: "/coach" }, { label: coachName }, { label: attrName }]}
      eyebrow={t("detail.attributeScore", "Tactical rating")}
      title={`🎯 ${attrName}`}
      subtitle={coachName}
      badges={s && (
        <>
          <Badge variant="gold">{s.scoreValue} / 100</Badge>
          <Badge variant={s.isCurrent ? "green" : "dim"}>{s.isCurrent ? t("detail.current", "Current") : t("detail.historic", "Historic")}</Badge>
        </>
      )}
      rows={s ? [
        { k: t("detail.coach", "Coach"), v: coachName },
        {
          k: t("detail.attribute", "Attribute"),
          v: attrName,
          vClassName: "blue",
          vStyle: { cursor: "pointer" },
          onClick: () => navigate(`/tactical-attributes/${s.attributeId}`),
        },
        { k: t("detail.score", "Score"), v: `${s.scoreValue} / 100`, vClassName: "gold" },
        { k: t("detail.evaluated", "Evaluated"), v: toDateInput(s.evaluationDate) || "—" },
        { k: t("detail.status", "Status"), v: s.isCurrent ? t("detail.current", "Current") : t("detail.historic", "Historic") },
      ] : []}
    >
      <Card>
        <CardHead title={t("detail.evolution", "Evolution")} />
        <CardBody>
          {evolution.map((e) => (
            <div
              key={e.id}
              onClick={e.id === s?.id ? undefined : () => navigate(`/coach-scores/${e.id}`)}
              style={{ cursor: e.id === s?.id ? "default" : "pointer", marginBottom: 10 }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "var(--fs-sm)", marginBottom: 4 }}>
                <span style={{ fontWeight: e.id === s?.id ? 800 : 400 }}>{toDateInput(e.evaluationDate)}</span>
                <span className="mn">{e.scoreValue}</span>
              </div>
              <div style={{ height: 6, borderRadius: 3, background: "var(--bg3)" }}>
                <div style={{ width: `${Math.min(100, Math.max(0, e.scoreValue))}%`, height: "100%", borderRadius: 3, background: e.isCurrent ? "var(--green)" : "var(--text3)" }} />
              </div>
            </div>
          ))}
        </CardBody>
      </Card>
    </RecordDetail>
  );
};

export default AttributeScoreDetailPage;
