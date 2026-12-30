import { useState } from "react";
import { useTranslation } from "react-i18next";
import DashSection from "../../dashboard/components/DashSection";
import DashField from "../../dashboard/components/DashField";
import { Card, CardBody } from "../../../components/atoms/Card";
import Badge from "../../../components/atoms/Badge";
import { useCompetitions, useRecalculateCompetitionStats } from "../../competitions/hooks/useCompetitions";
import Icon from "../../../components/atoms/Icon";

/**
 * Recálculo de estadísticas bajo demanda (FP-55). Usa la mutación real
 * `competitionStatsRecalculate` (job asíncrono en BullMQ): el worker recalcula
 * todas las stages y notifica al operador.
 */
const RecalcStats = () => {
  const { t } = useTranslation();
  const competitions = useCompetitions({ page: 1, limit: 200 });
  const recalc = useRecalculateCompetitionStats();
  const [competitionId, setCompetitionId] = useState("");
  const [result, setResult] = useState(null); // { ok, text }

  const rows = competitions.data?.items ?? [];

  const run = async () => {
    if (!competitionId) {
      setResult({ ok: false, text: t("stats.selectCompetition", "Select a competition first.") });
      return;
    }
    setResult(null);
    try {
      const job = await recalc.mutateAsync(competitionId);
      setResult({
        ok: true,
        text: t("stats.queued", "Recalculation queued (job {{job}}).", { job: job?.jobId ?? "—" }),
      });
    } catch (e) {
      setResult({ ok: false, text: e.message });
    }
  };

  return (
    <DashSection id="recalc" title={t("sections.recalc")} icon="calculator">
      <Card><CardBody>
        <div className="dash-form">
          <DashField label={t("sections.competitions", "Competition")}>
            <select
              className="dash-select"
              value={competitionId}
              onChange={(e) => setCompetitionId(e.target.value)}
              disabled={recalc.isPending}
            >
              <option value="">
                {competitions.isLoading ? t("common.loading", "Loading…") : t("stats.selectCompetition", "Select a competition")}
              </option>
              {rows.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </DashField>
        </div>
        <button
          type="button"
          className="dash-btn dash-btn-g"
          onClick={run}
          disabled={recalc.isPending || !competitionId}
          style={{ marginTop: 4 }}
        >
          {recalc.isPending ? t("stats.recalculating", "Queuing recalc…") : t("stats.recalculate", "Recalculate statistics")}
        </button>
        {result && (
          <div
            role="status"
            style={{
              marginTop: 14, padding: "10px 12px", borderRadius: 6, fontSize: 12,
              background: result.ok ? "rgba(0,212,106,.1)" : "rgba(230,57,70,.1)",
              border: `1px solid ${result.ok ? "var(--green-border)" : "var(--red)"}`,
              color: "var(--text)",
            }}
          >
            {result.ok && <Badge variant="green"><Icon name="check" size={13} /></Badge>}
            <span style={{ marginLeft: result.ok ? 8 : 0 }}>{result.text}</span>
          </div>
        )}
      </CardBody></Card>
    </DashSection>
  );
};

export default RecalcStats;
