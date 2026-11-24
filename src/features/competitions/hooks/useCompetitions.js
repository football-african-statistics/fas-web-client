/**
 * Hooks de react-query para temporadas, competiciones y fases (competitionsApi.js).
 *
 * Las mutations invalidan la lista correspondiente al completarse, para que la
 * UI se refresque sin trabajo manual. Requieren estar autenticado (SUPER_ADMIN).
 */
import { useMutation, useQuery, useQueryClient, keepPreviousData } from "@tanstack/react-query";
import {
  fetchSeasons,
  fetchSeason,
  createSeason,
  updateSeason,
  deleteSeason,
  fetchCompetitions,
  fetchCompetition,
  createCompetition,
  updateCompetition,
  deleteCompetition,
  fetchStages,
  fetchStage,
  createStage,
  updateStage,
  deleteStage,
  fetchStandings,
  fetchTopScorers,
  fetchTopMinutesPlayers,
  fetchCupBracket,
  generateLeagueSchedule,
  generateCupBracket,
  generateHybridGroups,
  generateHybridKnockout,
  fetchTopAssists,
  fetchTeamForm,
  searchCompetitions,
  recalculateCompetitionStats,
} from "../api/competitionsApi";
import { pickCompetition, stagesOf } from "../utils/competitionHelpers";

/** Claves de cache de react-query para competiciones. */
export const competitionKeys = {
  seasons: (page, limit) => ["seasons", "list", { page, limit }],
  season: (id) => ["seasons", "detail", id],
  competitions: (params) => ["competitions", "list", params],
  competition: (id) => ["competitions", "detail", id],
  stages: (page, limit) => ["stages", "list", { page, limit }],
  stage: (id) => ["stages", "detail", id],
  standings: (stageId) => ["standings", stageId],
  topScorers: (stageId, limit) => ["topScorers", stageId, limit],
  topMinutes: (stageId, limit) => ["topMinutesPlayers", stageId, limit],
  cupBracket: (stageId) => ["cupBracket", stageId],
};

/* ─────────────── Temporadas ─────────────── */

export function useSeasons({ page = 1, limit = 20 } = {}) {
  return useQuery({
    queryKey: competitionKeys.seasons(page, limit),
    queryFn: ({ signal }) => fetchSeasons({ page, limit, signal }),
    placeholderData: keepPreviousData,
  });
}

export function useSeason(id) {
  return useQuery({
    queryKey: competitionKeys.season(id),
    queryFn: ({ signal }) => fetchSeason(id, { signal }),
    enabled: Boolean(id),
  });
}

export function useCreateSeason() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: createSeason,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["seasons"] }),
  });
}

export function useUpdateSeason() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }) => updateSeason(id, input),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["seasons"] }),
  });
}

export function useDeleteSeason() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: deleteSeason,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["seasons"] }),
  });
}

/* ─────────────── Competiciones ─────────────── */

/**
 * Lista de competiciones con filtros opcionales
 * (`name`, `divisionLevel`, `international`, `countryCode`).
 */
export function useCompetitions({ page = 1, limit = 20, name, divisionLevel, international, countryCode } = {}) {
  const params = { page, limit, name, divisionLevel, international, countryCode };
  return useQuery({
    queryKey: competitionKeys.competitions(params),
    queryFn: ({ signal }) => fetchCompetitions({ ...params, signal }),
    placeholderData: keepPreviousData,
  });
}

export function useCompetition(id) {
  return useQuery({
    queryKey: competitionKeys.competition(id),
    queryFn: ({ signal }) => fetchCompetition(id, { signal }),
    enabled: Boolean(id),
  });
}

export function useCreateCompetition() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: createCompetition,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["competitions"] }),
  });
}

export function useUpdateCompetition() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }) => updateCompetition(id, input),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["competitions"] }),
  });
}

export function useDeleteCompetition() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: deleteCompetition,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["competitions"] }),
  });
}

/* ─────────────── Fases (stages) ─────────────── */

export function useStages({ page = 1, limit = 20 } = {}) {
  return useQuery({
    queryKey: competitionKeys.stages(page, limit),
    queryFn: ({ signal }) => fetchStages({ page, limit, signal }),
    placeholderData: keepPreviousData,
  });
}

export function useStage(id) {
  return useQuery({
    queryKey: competitionKeys.stage(id),
    queryFn: ({ signal }) => fetchStage(id, { signal }),
    enabled: Boolean(id),
  });
}

export function useCreateStage() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: createStage,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["stages"] }),
  });
}

export function useUpdateStage() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }) => updateStage(id, input),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["stages"] }),
  });
}

export function useDeleteStage() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: deleteStage,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["stages"] }),
  });
}

/* ─────────────── Read models por fase (públicos) ─────────────── */

export function useStandings(stageId) {
  return useQuery({
    queryKey: competitionKeys.standings(stageId),
    queryFn: ({ signal }) => fetchStandings(stageId, { signal }),
    enabled: Boolean(stageId),
  });
}

export function useTopScorers(stageId, { limit = 10 } = {}) {
  return useQuery({
    queryKey: competitionKeys.topScorers(stageId, limit),
    queryFn: ({ signal }) => fetchTopScorers(stageId, { limit, signal }),
    enabled: Boolean(stageId),
  });
}

export function useTopMinutesPlayers(stageId, { limit = 10 } = {}) {
  return useQuery({
    queryKey: competitionKeys.topMinutes(stageId, limit),
    queryFn: ({ signal }) => fetchTopMinutesPlayers(stageId, { limit, signal }),
    enabled: Boolean(stageId),
  });
}

export function useCupBracket(stageId) {
  return useQuery({
    queryKey: competitionKeys.cupBracket(stageId),
    queryFn: ({ signal }) => fetchCupBracket(stageId, { signal }),
    enabled: Boolean(stageId),
  });
}

/* ─────────────── Hooks compuestos para páginas públicas ─────────────── */

/* `stages` no admite filtro por competición: se trae una página amplia y se
   filtra en cliente (stagesOf). */
const ALL_STAGES = { page: 1, limit: 200 };

/**
 * Edición a mostrar de una competición con página propia (AFCON, CAF CL…),
 * identificada por su código base (ver COMPETITION_CODES), junto con sus fases.
 * `competition` es null si todavía no está cargada en la API.
 * @returns {{ competition: object|null, stages: Array, isLoading: boolean }}
 */
export function useCompetitionByCode(code) {
  const competitions = useCompetitions({ page: 1, limit: 100, international: true });
  const stages = useStages(ALL_STAGES);
  const competition = pickCompetition(competitions.data?.items, code);
  return {
    competition,
    stages: competition ? stagesOf(stages.data?.items, competition.id) : [],
    isLoading: competitions.isLoading || stages.isLoading,
  };
}

/**
 * Liga nacional a mostrar: la competición `competitionId` si viene; si no, la
 * primera liga nacional activa de primera división. Incluye sus fases.
 * @returns {{ competition: object|null, stages: Array, isLoading: boolean }}
 */
export function useLeagueCompetition(competitionId) {
  const byId = useCompetition(competitionId);
  const leagues = useCompetitions({ page: 1, limit: 50, international: false, divisionLevel: 1 });
  const stages = useStages(ALL_STAGES);
  const competition = competitionId
    ? byId.data ?? null
    : (leagues.data?.items ?? []).find((c) => c.isActive && c.competitionType === "LEAGUE") ?? null;
  return {
    competition,
    stages: competition ? stagesOf(stages.data?.items, competition.id) : [],
    isLoading: (competitionId ? byId.isLoading : leagues.isLoading) || stages.isLoading,
  };
}

/* ─────────────── Generación de calendarios (SUPER_ADMIN) ─────────────── */

/* Generar crea fases, jornadas, partidos y cuadros: se refresca todo lo derivado. */
const invalidateGenerated = (qc) =>
  ["stages", "fixtures", "matches", "standings", "cupBracket"].forEach((key) =>
    qc.invalidateQueries({ queryKey: [key] }),
  );

export function useGenerateLeagueSchedule() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: generateLeagueSchedule, onSuccess: () => invalidateGenerated(qc) });
}

export function useGenerateCupBracket() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: generateCupBracket, onSuccess: () => invalidateGenerated(qc) });
}

export function useGenerateHybridGroups() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: generateHybridGroups, onSuccess: () => invalidateGenerated(qc) });
}

export function useGenerateHybridKnockout() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: generateHybridKnockout, onSuccess: () => invalidateGenerated(qc) });
}

/**
 * Encola el recálculo de estadísticas de una competición (FP-55). Al completar
 * el worker, los standings llegan por realtime; de todos modos invalidamos las
 * caches derivadas para refrescar cuando el usuario navegue.
 */
export function useRecalculateCompetitionStats() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: recalculateCompetitionStats,
    onSuccess: () =>
      ["standings", "topScorers", "topMinutesPlayers", "topAssists"].forEach((key) =>
        qc.invalidateQueries({ queryKey: [key] }),
      ),
  });
}

/* ─────────────── Asistencias, racha y búsqueda ─────────────── */

export function useTopAssists(stageId, { limit = 10 } = {}) {
  return useQuery({
    queryKey: ["topAssists", stageId, limit],
    queryFn: ({ signal }) => fetchTopAssists(stageId, { limit, signal }),
    enabled: Boolean(stageId),
  });
}

export function useTeamForm(stageId, teamId, { last = 5 } = {}) {
  return useQuery({
    queryKey: ["teamForm", stageId, teamId, last],
    queryFn: ({ signal }) => fetchTeamForm(stageId, teamId, { last, signal }),
    enabled: Boolean(stageId && teamId),
  });
}

/** Búsqueda de competiciones por texto (no consulta con menos de 2 caracteres). */
export function useCompetitionsSearch(query, { limit = 10 } = {}) {
  const q = String(query ?? "").trim();
  return useQuery({
    queryKey: ["competitions", "search", q, limit],
    queryFn: ({ signal }) => searchCompetitions(q, { limit, signal }),
    enabled: q.length >= 2,
    placeholderData: keepPreviousData,
  });
}
