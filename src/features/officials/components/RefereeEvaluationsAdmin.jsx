import { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";
import CrudPanel from "../../locations/components/CrudPanel";
import DashField from "../../dashboard/components/DashField";
import {
  useReferees,
  useRefereeEvaluations,
  useRefereeEvaluationSummary,
  useCreateRefereeEvaluation,
  useUpdateRefereeEvaluation,
  useDeleteRefereeEvaluation,
} from "../hooks/useOfficials";
import { useMatches } from "../../matches/hooks/useMatches";
import { useMatchContext } from "../../matches/hooks/useMatchContext";
import { fullName } from "../../../lib/entityFormat";
import { formatDayMonthYear, splitDateTime } from "../../../lib/dateTime";

const GEO = ["platform:configure", "editorial:access"];
const fmt1 = (n) => (n === null || n === undefined ? "—" : Number(n).toFixed(1));
const score = (name, label) => ({ name, label, type: "number", required: true, placeholder: "1-10" });

/**
 * Evaluaciones de árbitros: se elige el árbitro, se ven sus medias y sus
 * evaluaciones, y se registran, editan o borran (opcionalmente ligadas a un partido).
 */
const RefereeEvaluationsAdmin = () => {
  const { t } = useTranslation();
  const [refereeId, setRefereeId] = useState("");
  const referees = useReferees({ page: 1, limit: 300 });
  const evaluations = useRefereeEvaluations(refereeId);
  const summary = useRefereeEvaluationSummary(refereeId);
  const matches = useMatches({ page: 1, limit: 200 });
  const ctx = useMatchContext();
  const create = useCreateRefereeEvaluation();
  const update = useUpdateRefereeEvaluation();
  const remove = useDeleteRefereeEvaluation();

  const toFormValues = useCallback((r) => ({
    matchId: r.matchId ?? "",
    gameControl: r.gameControl ?? "",
    ruleApplication: r.ruleApplication ?? "",
    positioning: r.positioning ?? "",
    communication: r.communication ?? "",
    physicalCondition: r.physicalCondition ?? "",
    conflictedDecisions: r.conflictedDecisions ?? "",
    reportNotes: r.reportNotes ?? "",
  }), []);

  const items = referees.data?.items ?? [];
  const matchOptions = (matches.data?.items ?? []).map((m) => ({
    value: m.id,
    label: `${ctx.teamName(m.homeTeamId) ?? "—"} vs ${ctx.teamName(m.awayTeamId) ?? "—"} · ${formatDayMonthYear(splitDateTime(m.kickOff).date) || "—"}`,
  }));
  const s = summary.data;

  return (
    <CrudPanel
      id="refereeEvaluations"
      title={t("sections.refereeEvaluations")}
      icon="star"
      permission={GEO}
      toolbar={
        <div style={{ display: "flex", gap: 16, alignItems: "flex-end", flexWrap: "wrap", marginBottom: 12 }}>
          <div style={{ minWidth: 260 }}>
            <DashField label="Referee">
              <select className="dash-select" aria-label="Referee" value={refereeId} onChange={(e) => setRefereeId(e.target.value)}>
                <option value="">{items.length ? "Select a referee" : "No referees yet"}</option>
                {items.map((r) => <option key={r.id} value={r.id}>{fullName(r)}</option>)}
              </select>
            </DashField>
          </div>
          {s && (
            <div style={{ fontSize: 12, color: "var(--text2)" }}>
              {s.evaluationsCount} evaluation(s) · Overall <b>{fmt1(s.avgOverall)}</b> · Control {fmt1(s.avgGameControl)} · Rules {fmt1(s.avgRuleApplication)} · Positioning {fmt1(s.avgPositioning)} · Communication {fmt1(s.avgCommunication)}
            </div>
          )}
        </div>
      }
      createLabel={t("actions.addEvaluation", "Add evaluation")}
      empty={refereeId ? "No evaluations yet." : "Select a referee to see and add evaluations."}
      rows={evaluations.data ?? []}
      loading={Boolean(refereeId) && evaluations.isLoading}
      loadError={evaluations.isError ? evaluations.error?.message : undefined}
      busy={create.isPending || update.isPending || remove.isPending || !refereeId}
      fields={[
        { name: "matchId", label: "Match", type: "select", options: matchOptions, placeholder: "Optional" },
        score("gameControl", "Game control"),
        score("ruleApplication", "Rule application"),
        score("positioning", "Positioning"),
        score("communication", "Communication"),
        { name: "physicalCondition", label: "Physical condition", type: "number", placeholder: "1-10" },
        { name: "conflictedDecisions", label: "Conflicted decisions", type: "number", placeholder: "e.g. 0" },
        { name: "reportNotes", label: "Notes", placeholder: "Optional" },
      ]}
      columns={[
        { key: "createdAt", label: "Date", render: (r) => String(r.createdAt).slice(0, 10) },
        { key: "overallScore", label: "Overall", align: "center", render: (r) => fmt1(r.overallScore) },
        { key: "gameControl", label: "Control", align: "center" },
        { key: "ruleApplication", label: "Rules", align: "center" },
        { key: "positioning", label: "Pos.", align: "center" },
        { key: "communication", label: "Comm.", align: "center" },
      ]}
      toFormValues={toFormValues}
      onCreate={(values) => create.mutateAsync({ ...values, refereeId })}
      onUpdate={(id, values) => update.mutateAsync({ id, refereeId, input: values })}
      onDelete={(id) => remove.mutateAsync({ id, refereeId })}
    />
  );
};

export default RefereeEvaluationsAdmin;
