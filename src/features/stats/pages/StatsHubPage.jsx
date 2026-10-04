import { useState } from "react";
import PropTypes from "prop-types";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import PageHero from "../../../components/molecules/PageHero";
import { Card, CardHead } from "../../../components/atoms/Card";
import DashField from "../../dashboard/components/DashField";
import {
  useStages,
  useCompetitions,
  useTopScorers,
  useTopMinutesPlayers,
  useTopAssists,
} from "../../competitions/hooks/useCompetitions";
import { useTeamLookup, usePlayerLookup } from "../../competitions/hooks/useEntityLookup";
import { fullName } from "../../../lib/entityFormat";

/* Contenido de demostración mientras no haya fases de liga cargadas en la API. */
const TOP_SCORERS = [
  { r: 1, name: "Stéphane Bahoken", team: "Canon Yaoundé", v: 17 },
  { r: 2, name: "Percy Tau", team: "Al Ahly", v: 15 },
  { r: 3, name: "Fashion Sakala", team: "Pyramids", v: 14 },
  { r: 4, name: "Sadio Mané", team: "Al Ahly", v: 13 },
];
const TOP_ASSISTS = [
  { r: 1, name: "Achraf Hakimi", team: "Wydad", v: 11 },
  { r: 2, name: "Zizo", team: "Al Ahly", v: 10 },
  { r: 3, name: "Ilias Chair", team: "Raja", v: 9 },
];
const TOP_MINUTES = [
  { r: 1, name: "René Mbida", team: "Canon · GK", v: "1,980" },
  { r: 2, name: "Blaise Malong", team: "Coton · DEF", v: "1,942" },
  { r: 3, name: "Sébastien Kalla", team: "Tonnerre · MID", v: "1,918" },
];

const Board = ({ title, rows, unit, empty }) => {
  const navigate = useNavigate();
  return (
    <Card>
      <CardHead title={title} />
      <div style={{ padding: "4px 14px 10px" }}>
        {rows.length === 0 && <div className="dash-empty">{empty}</div>}
        {rows.map((s) => (
          <div className="scorer-row" key={s.r}>
            <div className={`sc-rank ${s.r === 1 ? "gold" : ""}`}>{s.r}</div>
            <div className="sc-info">
              <div className="sc-name" style={s.playerId ? { cursor: "pointer" } : undefined} onClick={s.playerId ? () => navigate(`/player/${s.playerId}`) : undefined}>{s.name}</div>
              <div className="sc-team">{s.team}</div>
            </div>
            <div><div className="sc-goals">{s.v}</div><div className="sc-sub">{unit}</div></div>
          </div>
        ))}
      </div>
    </Card>
  );
};

Board.propTypes = {
  title: PropTypes.string.isRequired,
  rows: PropTypes.array.isRequired,
  unit: PropTypes.string,
  empty: PropTypes.string,
};

/**
 * Hub de estadísticas — leaderboards por competición.
 * API-first: goleadores, asistencias y minutos de la fase elegida (por defecto
 * la primera fase de liga/grupos); fallback a los rankings de demostración
 * mientras la API no tenga fases.
 */
const StatsHubPage = () => {
  const { t } = useTranslation();
  const stages = useStages({ page: 1, limit: 200 });
  const competitions = useCompetitions({ page: 1, limit: 200 });
  const team = useTeamLookup();
  const player = usePlayerLookup();
  const [stageId, setStageId] = useState("");

  const competitionName = (id) => competitions.data?.items?.find((c) => c.id === id)?.name ?? "—";
  const tableStages = (stages.data?.items ?? []).filter((s) => s.stageType !== "KNOCKOUT");
  const usingApi = tableStages.length > 0;
  const current = stageId || tableStages[0]?.id;
  const scorers = useTopScorers(usingApi ? current : undefined, { limit: 10 });
  const minutes = useTopMinutesPlayers(usingApi ? current : undefined, { limit: 10 });
  const assists = useTopAssists(usingApi ? current : undefined, { limit: 10 });

  const toRow = (value) => (x) => ({
    r: x.position,
    playerId: x.playerId,
    name: fullName(player(x.playerId)) || "—",
    team: team(x.teamId)?.name ?? "—",
    v: value(x),
  });
  const scorerRows = usingApi ? (scorers.data ?? []).map(toRow((x) => x.goals)) : TOP_SCORERS;
  const assistRows = usingApi ? (assists.data ?? []).map(toRow((x) => x.assists)) : TOP_ASSISTS;
  const minuteRows = usingApi ? (minutes.data ?? []).map(toRow((x) => x.minutes.toLocaleString("en-US"))) : TOP_MINUTES;

  return (
    <div>
      <PageHero
        style={{ background: "var(--bg2)" }}
        eyebrow={t("statsHub.eyebrow", "Statistics")}
        title="📈 Continental Leaderboards"
        subtitle={t("statsHub.sub", "Top performers across African leagues this season.")}
      />
      <div className="wrap">
        {usingApi && (
          <div style={{ maxWidth: 420, marginBottom: 16 }}>
            <DashField label={t("statsHub.competition", "Competition")}>
              <select className="dash-select" aria-label="Competition" value={current} onChange={(e) => setStageId(e.target.value)}>
                {tableStages.map((s) => <option key={s.id} value={s.id}>{competitionName(s.competitionId)} · {s.name}</option>)}
              </select>
            </DashField>
          </div>
        )}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(260px,1fr))", gap: 16 }}>
          <Board title={t("statsHub.scorers", "Top scorers")} rows={scorerRows} unit="goals" empty={t("statsHub.noData", "No data yet for this competition.")} />
          <Board title={t("statsHub.assists", "Top assists")} rows={assistRows} unit="assists" empty={t("statsHub.noData", "No data yet for this competition.")} />
          <Board title={t("statsHub.minutes", "Most minutes")} rows={minuteRows} unit="min" empty={t("statsHub.noData", "No data yet for this competition.")} />
        </div>
      </div>
    </div>
  );
};

export default StatsHubPage;
