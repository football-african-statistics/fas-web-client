import { useState } from "react";
import { useTranslation } from "react-i18next";
import DashSection from "../../dashboard/components/DashSection";
import DashField from "../../dashboard/components/DashField";
import DashAction from "../../dashboard/components/DashAction";
import { Card, CardBody } from "../../../components/atoms/Card";
import Spinner from "../../../components/atoms/Spinner";
import {
  useStages,
  useCompetitions,
  useGenerateLeagueSchedule,
  useGenerateCupBracket,
  useGenerateHybridGroups,
  useGenerateHybridKnockout,
} from "../hooks/useCompetitions";
import { useAllTeams } from "../../teams/hooks/useTeams";

const GEO = ["platform:configure", "editorial:access"];
const GROUP_LETTERS = "ABCDEFGHIJKL".split("");

const MODES = [
  { value: "league", label: "League schedule (round robin)" },
  { value: "cup", label: "Cup bracket (knockout)" },
  { value: "hybridGroups", label: "Hybrid — group stage" },
  { value: "hybridKnockout", label: "Hybrid — knockout from groups" },
];

/** Resumen legible del resultado de cada generador. */
const summarize = (mode, r) => {
  if (mode === "league") return `Created ${r.matchesCreated} matches over ${r.matchdays} matchdays.`;
  if (mode === "cup") return `Created ${r.tiesCreated} ties in ${r.rounds} rounds (${r.firstRoundMatches} first-round matches).`;
  if (mode === "hybridGroups") return `Created ${r.groupsCreated} groups.`;
  return `Knockout stage created (${r.knockoutStageId}).`;
};

/**
 * Generación automática de calendarios contra la API:
 * - Liga: todos contra todos en una fase ROUND_ROBIN (leagueScheduleGenerate).
 * - Copa: cuadro eliminatorio en una fase KNOCKOUT, a 1 o 2 partidos (cupBracketGenerate).
 * - Híbrida: grupos de una competición HYBRID (hybridGroupsGenerate) y después su
 *   eliminatoria con los clasificados (hybridKnockoutGenerate).
 */
const ScheduleGeneratorAdmin = () => {
  const { t } = useTranslation();
  const stages = useStages({ page: 1, limit: 200 });
  const competitions = useCompetitions({ page: 1, limit: 200 });
  // El generador necesita el catálogo completo: no basta con la primera página.
  const teams = useAllTeams();
  const league = useGenerateLeagueSchedule();
  const cup = useGenerateCupBracket();
  const hybridGroups = useGenerateHybridGroups();
  const hybridKnockout = useGenerateHybridKnockout();

  const [mode, setMode] = useState("league");
  const [targetId, setTargetId] = useState("");
  const [legs, setLegs] = useState("1");
  const [qualifiers, setQualifiers] = useState("2");
  const [filter, setFilter] = useState("");
  const [selection, setSelection] = useState({}); // teamId → true (liga/copa) o letra de grupo (híbrida)
  const [result, setResult] = useState(null); // { ok, text }

  const compName = (id) => competitions.data?.items?.find((c) => c.id === id)?.name ?? "—";
  const stageType = mode === "league" ? "ROUND_ROBIN" : "KNOCKOUT";
  const usesStage = mode === "league" || mode === "cup";
  const targets = usesStage
    ? (stages.data?.items ?? []).filter((s) => s.stageType === stageType).map((s) => ({ value: s.id, label: `${compName(s.competitionId)} · ${s.name}` }))
    : (competitions.data?.items ?? []).filter((c) => c.competitionType === "HYBRID").map((c) => ({ value: c.id, label: c.name }));

  const allTeams = teams.data?.items ?? [];
  const teamList = allTeams.filter((tm) => tm.name.toLowerCase().includes(filter.trim().toLowerCase()));
  const chosen = Object.entries(selection).filter(([, v]) => v);
  const busy = league.isPending || cup.isPending || hybridGroups.isPending || hybridKnockout.isPending;

  const changeMode = (m) => { setMode(m); setTargetId(""); setSelection({}); setResult(null); };

  const run = async () => {
    setResult(null);
    if (!targetId) return setResult({ ok: false, text: usesStage ? "Select a stage." : "Select a competition." });
    try {
      let r;
      if (mode === "league") {
        r = await league.mutateAsync({ stageId: targetId, teamIds: chosen.map(([id]) => id) });
      } else if (mode === "cup") {
        r = await cup.mutateAsync({ stageId: targetId, teamIds: chosen.map(([id]) => id), legs: Number(legs) });
      } else if (mode === "hybridGroups") {
        const byGroup = {};
        chosen.forEach(([id, letter]) => { (byGroup[letter] ??= []).push(id); });
        const groups = Object.keys(byGroup).sort().map((letter) => ({ name: `Group ${letter}`, teamIds: byGroup[letter], qualifiers: Number(qualifiers) }));
        r = await hybridGroups.mutateAsync({ competitionId: targetId, groups });
      } else {
        r = await hybridKnockout.mutateAsync(targetId);
      }
      setResult({ ok: true, text: summarize(mode, r) });
      setSelection({});
    } catch (e) {
      setResult({ ok: false, text: e.message });
    }
  };

  return (
    <DashSection id="scheduleGenerator" title={t("sections.scheduleGenerator")} icon="dna">
      <Card><CardBody>
        <div className="dash-form">
          <DashField label="Generator">
            <select className="dash-select" aria-label="Generator" value={mode} onChange={(e) => changeMode(e.target.value)}>
              {MODES.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
            </select>
          </DashField>
          <DashField label={usesStage ? `Stage (${stageType})` : "Competition (HYBRID)"}>
            <select className="dash-select" aria-label="Target" value={targetId} onChange={(e) => setTargetId(e.target.value)}>
              <option value="">{targets.length ? "Select…" : "None available — create one first"}</option>
              {targets.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </DashField>
          {mode === "cup" && (
            <DashField label="Legs">
              <select className="dash-select" value={legs} onChange={(e) => setLegs(e.target.value)}>
                <option value="1">Single match</option>
                <option value="2">Home & away</option>
              </select>
            </DashField>
          )}
          {mode === "hybridGroups" && (
            <DashField label="Qualifiers per group">
              <input type="number" min="1" className="dash-input" value={qualifiers} onChange={(e) => setQualifiers(e.target.value)} />
            </DashField>
          )}
        </div>

        {mode !== "hybridKnockout" && (
          <div style={{ marginTop: 12 }}>
            <DashField label={`Teams (${chosen.length} selected${filter ? ` · ${teamList.length} shown` : ` · ${allTeams.length} total`})`}>
              <input
                className="dash-input"
                placeholder="Filter teams…"
                aria-label="Filter teams"
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
              />
            </DashField>
            <div style={{ maxHeight: 220, overflowY: "auto", border: "1px solid var(--border)", borderRadius: 6, marginTop: 6, padding: "4px 10px" }}>
              {teams.isLoading && (
                <div className="spinner-block">
                  <Spinner label={t("scheduleGenerator.loadingTeams", "Loading teams…")} />
                </div>
              )}
              {teams.isError && <div className="dash-empty" style={{ color: "var(--red)" }}>{teams.error?.message}</div>}
              {!teams.isLoading && !teams.isError && teamList.length === 0 && <div className="dash-empty">No teams.</div>}
              {teamList.map((tm) => (
                <div key={tm.id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "4px 0", fontSize: 13 }}>
                  {mode === "hybridGroups" ? (
                    <>
                      <span>{tm.name}</span>
                      <select
                        className="dash-select"
                        aria-label={`Group for ${tm.name}`}
                        style={{ width: 90 }}
                        value={selection[tm.id] || ""}
                        onChange={(e) => setSelection((s) => ({ ...s, [tm.id]: e.target.value || undefined }))}
                      >
                        <option value="">—</option>
                        {GROUP_LETTERS.map((l) => <option key={l} value={l}>Group {l}</option>)}
                      </select>
                    </>
                  ) : (
                    <label style={{ display: "flex", gap: 8, alignItems: "center", cursor: "pointer" }}>
                      <input
                        type="checkbox"
                        checked={Boolean(selection[tm.id])}
                        onChange={(e) => setSelection((s) => ({ ...s, [tm.id]: e.target.checked || undefined }))}
                      />
                      {tm.name}
                    </label>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        <div style={{ marginTop: 12 }}>
          <DashAction type="button" permission={GEO} onClick={run} disabled={busy}>
            {busy ? "Generating…" : t("actions.generate", "Generate")}
          </DashAction>
        </div>
        {result && (
          <div role="alert" style={{ marginTop: 12, padding: "9px 12px", borderRadius: 6, fontSize: 12, background: result.ok ? "rgba(0,212,106,.1)" : "rgba(230,57,70,.1)", color: result.ok ? "var(--green)" : "var(--red)" }}>
            {result.text}
          </div>
        )}
      </CardBody></Card>
    </DashSection>
  );
};

export default ScheduleGeneratorAdmin;
