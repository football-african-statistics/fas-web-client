import { useState } from "react";
import { useTranslation } from "react-i18next";
import CrudPanel from "../../locations/components/CrudPanel";
import { useMatches, useCreateMatch, useUpdateMatch, useDeleteMatch, useFixtures } from "../hooks/useMatches";
import { useMatchContext } from "../hooks/useMatchContext";
import { useAllTeams } from "../../teams/hooks/useTeams";
import { useStadiums } from "../../locations/hooks/useLocations";
import { useReferees } from "../../officials/hooks/useOfficials";
import { useStages, useCompetitions } from "../../competitions/hooks/useCompetitions";
import { MATCH_STATUSES } from "../api/matchesApi";
import { formatDayMonthYear, toDateTimeInput, splitDateTime } from "../../../lib/dateTime";
import { fullName } from "../../../lib/entityFormat";

const GEO = ["platform:configure", "editorial:access"];
const LIMIT = 15;

/**
 * Panel admin de partidos (CRUD real contra la API). Se usa también para cargar
 * resultados: basta editar el partido, poner el marcador y status FINISHED; el
 * backend recalcula standings/goleadores a partir de ahí.
 */
const MatchesAdmin = () => {
  const { t } = useTranslation();
  const [page, setPage] = useState(1);
  const matches = useMatches({ page, limit: LIMIT });
  const fixtures = useFixtures({ page: 1, limit: 500 });
  const stages = useStages({ page: 1, limit: 200 });
  const competitions = useCompetitions({ page: 1, limit: 200 });
  const teams = useAllTeams();
  const stadiums = useStadiums({ page: 1, limit: 300 });
  const referees = useReferees({ page: 1, limit: 300 });
  const ctx = useMatchContext();
  const create = useCreateMatch();
  const update = useUpdateMatch();
  const remove = useDeleteMatch();

  const fixtureLabel = (f) => {
    const stage = stages.data?.items?.find((s) => s.id === f.stageId);
    const comp = competitions.data?.items?.find((c) => c.id === stage?.competitionId);
    return `${comp?.name ?? "—"} · ${stage?.name ?? "—"} · MD ${f.matchdayNumber}`;
  };
  const fixtureOptions = (fixtures.data?.items ?? []).map((f) => ({ value: f.id, label: fixtureLabel(f) }));
  const teamOptions = (teams.data?.items ?? []).map((tm) => ({ value: tm.id, label: tm.name }));
  const stadiumOptions = (stadiums.data?.items ?? []).map((s) => ({ value: s.id, label: s.name }));
  const refereeOptions = (referees.data?.items ?? []).map((r) => ({ value: r.id, label: fullName(r) }));
  const statusOptions = MATCH_STATUSES.map((s) => ({ value: s, label: s }));

  const rows = (matches.data?.items ?? []).map((m) => ({
    ...m,
    name: `${m.homeTeam?.name ?? ctx.teamName(m.homeTeamId) ?? "—"} vs ${m.awayTeam?.name ?? ctx.teamName(m.awayTeamId) ?? "—"}`,
  }));

  return (
    <CrudPanel
      id="matches"
      title={t("sections.matches")}
      icon="circle-dot"
      permission={GEO}
      createLabel={t("actions.addMatch", "Add match")}
      empty="No matches yet — add one above."
      rows={rows}
      loading={matches.isLoading}
      loadError={matches.isError ? matches.error?.message : undefined}
      page={page}
      totalPages={matches.data?.meta?.totalPages ?? 1}
      onPageChange={setPage}
      busy={create.isPending || update.isPending || remove.isPending}
      fields={[
        { name: "fixtureId", label: "Matchday", type: "select", required: true, options: fixtureOptions, placeholder: "Select a matchday" },
        { name: "homeTeamId", label: "Home team", type: "select", required: true, options: teamOptions, placeholder: "Select home team" },
        { name: "awayTeamId", label: "Away team", type: "select", required: true, options: teamOptions, placeholder: "Select away team" },
        { name: "kickOff", label: "Kick-off", type: "datetime-local" },
        { name: "status", label: "Status", type: "select", options: statusOptions, placeholder: "SCHEDULED" },
        { name: "stadiumId", label: "Stadium", type: "select", options: stadiumOptions, placeholder: "Select a stadium" },
        { name: "refereeId", label: "Referee", type: "select", options: refereeOptions, placeholder: "Select a referee" },
        { name: "homeScore", label: "Home score", type: "number", placeholder: "e.g. 2" },
        { name: "awayScore", label: "Away score", type: "number", placeholder: "e.g. 1" },
        { name: "homeScoreEt", label: "Home score (ET)", type: "number" },
        { name: "awayScoreEt", label: "Away score (ET)", type: "number" },
        { name: "homePenalties", label: "Home penalties", type: "number" },
        { name: "awayPenalties", label: "Away penalties", type: "number" },
        { name: "attendance", label: "Attendance", type: "number", placeholder: "e.g. 38500" },
      ]}
      columns={[
        { key: "name", label: "Match" },
        { key: "kickOff", label: "Kick-off", render: (r) => { const { date, time } = splitDateTime(r.kickOff); return date ? `${formatDayMonthYear(date)} ${time}` : "—"; } },
        { key: "score", label: "Score", align: "center", render: (r) => (r.homeScore ?? null) === null ? "—" : `${r.homeScore} - ${r.awayScore ?? 0}` },
        { key: "status", label: "Status", align: "center" },
      ]}
      toFormValues={(row) => ({
        fixtureId: row.fixtureId ?? "",
        homeTeamId: row.homeTeamId ?? "",
        awayTeamId: row.awayTeamId ?? "",
        kickOff: toDateTimeInput(row.kickOff),
        status: row.status ?? "",
        stadiumId: row.stadiumId ?? "",
        refereeId: row.refereeId ?? "",
        homeScore: row.homeScore ?? "",
        awayScore: row.awayScore ?? "",
        homeScoreEt: row.homeScoreEt ?? "",
        awayScoreEt: row.awayScoreEt ?? "",
        homePenalties: row.homePenalties ?? "",
        awayPenalties: row.awayPenalties ?? "",
        attendance: row.attendance ?? "",
      })}
      onCreate={(values) => create.mutateAsync(values)}
      onUpdate={(id, values) => update.mutateAsync({ id, input: values })}
      onDelete={(id) => remove.mutateAsync(id)}
    />
  );
};

export default MatchesAdmin;
