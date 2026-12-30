import { useState } from "react";
import { useTranslation } from "react-i18next";
import CrudPanel from "../../locations/components/CrudPanel";
import MatchPicker from "./MatchPicker";
import {
  useTeamMatchStatistics,
  usePlayerMatchStatistics,
  useUpsertTeamMatchStatistic,
  useUpsertPlayerMatchStatistic,
} from "../hooks/useMatches";
import { useMatchContext } from "../hooks/useMatchContext";
import { usePlayers } from "../../players/hooks/usePlayers";
import { fullName } from "../../../lib/entityFormat";

const GEO = ["platform:configure", "editorial:access"];

const TEAM_STAT_FIELDS = [
  { name: "possession", label: "Possession %", type: "number", placeholder: "e.g. 54" },
  { name: "totalShots", label: "Shots", type: "number" },
  { name: "shotsOnTarget", label: "Shots on target", type: "number" },
  { name: "corners", label: "Corners", type: "number" },
  { name: "fouls", label: "Fouls", type: "number" },
  { name: "offsides", label: "Offsides", type: "number" },
];

const PLAYER_STAT_FIELDS = [
  { name: "minutesPlayed", label: "Minutes", type: "number", placeholder: "e.g. 90" },
  { name: "goals", label: "Goals", type: "number" },
  { name: "assists", label: "Assists", type: "number" },
  { name: "shotsOnTarget", label: "Shots on target", type: "number" },
  { name: "shotsOffTarget", label: "Shots off target", type: "number" },
  { name: "passesCompleted", label: "Passes completed", type: "number" },
  { name: "passesTotal", label: "Passes total", type: "number" },
  { name: "foulsCommitted", label: "Fouls committed", type: "number" },
  { name: "foulsDrawn", label: "Fouls drawn", type: "number" },
  { name: "yellowCards", label: "Yellow cards", type: "number" },
  { name: "redCards", label: "Red cards", type: "number" },
  { name: "distanceCoveredKm", label: "Distance (km)", type: "number" },
];

const pick = (row, fields) => Object.fromEntries(fields.map((f) => [f.name, row[f.name] ?? ""]));

/**
 * Estadísticas de partido (por equipo y por jugador). Ambas son "upsert" en la
 * API (clave matchId + teamId / playerId): crear y editar llaman a la misma
 * mutation, así que no hay borrado.
 */
const MatchStatsAdmin = () => {
  const { t } = useTranslation();
  const [match, setMatch] = useState(null);
  const teamStats = useTeamMatchStatistics(match?.id);
  const playerStats = usePlayerMatchStatistics(match?.id);
  const players = usePlayers({ page: 1, limit: 500 });
  const ctx = useMatchContext();
  const upsertTeam = useUpsertTeamMatchStatistic();
  const upsertPlayer = useUpsertPlayerMatchStatistic();

  const teamIds = match ? [match.homeTeamId, match.awayTeamId] : [];
  const teamOptions = teamIds.map((id) => ({ value: id, label: ctx.teamName(id) ?? id }));
  const allPlayers = players.data?.items ?? [];
  const playerOptions = allPlayers
    .filter((p) => teamIds.includes(p.teamId))
    .map((p) => ({ value: p.id, label: `${fullName(p)} (${ctx.teamName(p.teamId) ?? "—"})` }));
  const playerOf = (id) => allPlayers.find((p) => p.id === id);

  const upsertTeamStat = (values) => upsertTeam.mutateAsync({ ...values, matchId: match.id });
  /* El teamId del jugador sale de su ficha (la API lo exige en el upsert). */
  const upsertPlayerStat = (values) =>
    upsertPlayer.mutateAsync({ ...values, matchId: match.id, teamId: playerOf(values.playerId)?.teamId });

  return (
    <>
      <CrudPanel
        id="matchStats"
        title={t("sections.matchStats")}
        icon="bar-chart-3"
        permission={GEO}
        toolbar={<MatchPicker value={match?.id} onChange={setMatch} />}
        createLabel={t("actions.saveStats", "Save stats")}
        empty={match ? "No team stats for this match yet." : "Select a match to edit its stats."}
        rows={(teamStats.data ?? []).map((s) => ({ ...s, name: ctx.teamName(s.teamId) ?? "—" }))}
        loading={Boolean(match) && teamStats.isLoading}
        loadError={teamStats.isError ? teamStats.error?.message : undefined}
        busy={upsertTeam.isPending || !match}
        fields={[{ name: "teamId", label: "Team", type: "select", required: true, options: teamOptions, placeholder: "Select a team" }, ...TEAM_STAT_FIELDS]}
        columns={[
          { key: "name", label: "Team" },
          { key: "possession", label: "Poss.", align: "center", render: (r) => (r.possession ?? null) === null ? "—" : `${r.possession}%` },
          { key: "totalShots", label: "Shots", align: "center" },
          { key: "shotsOnTarget", label: "On target", align: "center" },
          { key: "corners", label: "Corners", align: "center" },
        ]}
        toFormValues={(row) => ({ teamId: row.teamId, ...pick(row, TEAM_STAT_FIELDS) })}
        onCreate={upsertTeamStat}
        onUpdate={(_, values) => upsertTeamStat(values)}
      />
      <CrudPanel
        id="playerMatchStats"
        title={t("sections.playerMatchStats")}
        icon="footprints"
        permission={GEO}
        createLabel={t("actions.saveStats", "Save stats")}
        empty={match ? "No player stats for this match yet." : "Select a match above to edit player stats."}
        rows={(playerStats.data ?? []).map((s) => ({ ...s, name: fullName(playerOf(s.playerId)) || "—" }))}
        loading={Boolean(match) && playerStats.isLoading}
        loadError={playerStats.isError ? playerStats.error?.message : undefined}
        busy={upsertPlayer.isPending || !match}
        fields={[{ name: "playerId", label: "Player", type: "select", required: true, options: playerOptions, placeholder: "Select a player" }, ...PLAYER_STAT_FIELDS]}
        columns={[
          { key: "name", label: "Player" },
          { key: "team", label: "Team", render: (r) => ctx.teamName(r.teamId) ?? "—" },
          { key: "minutesPlayed", label: "Min", align: "center" },
          { key: "goals", label: "G", align: "center" },
          { key: "assists", label: "A", align: "center" },
        ]}
        toFormValues={(row) => ({ playerId: row.playerId, ...pick(row, PLAYER_STAT_FIELDS) })}
        onCreate={upsertPlayerStat}
        onUpdate={(_, values) => upsertPlayerStat(values)}
      />
    </>
  );
};

export default MatchStatsAdmin;
