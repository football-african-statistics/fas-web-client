/**
 * Hooks de react-query para jornadas, partidos, eventos, alineaciones y
 * estadísticas de partido (matchesApi.js).
 *
 * Las mutations invalidan la lista correspondiente al completarse, para que la
 * UI se refresque sin trabajo manual. Requieren estar autenticado (SUPER_ADMIN).
 */
import { useMutation, useQuery, useQueries, useQueryClient, keepPreviousData } from "@tanstack/react-query";
import {
  fetchFixtures,
  createFixture,
  updateFixture,
  deleteFixture,
  fetchMatches,
  MATCH_FILTERS,
  fetchMatch,
  createMatch,
  updateMatch,
  deleteMatch,
  fetchMatchEvents,
  fetchMatchEvent,
  createMatchEvent,
  fetchMatchLineups,
  fetchTeamMatchStatistics,
  fetchPlayerMatchStatistics,
  upsertTeamMatchStatistic,
  upsertPlayerMatchStatistic,
  updateMatchEvent,
  deleteMatchEvent,
  createMatchLineup,
  updateMatchLineup,
  deleteMatchLineup,
} from "../api/matchesApi";

/** Claves de cache de react-query para partidos. */
export const matchKeys = {
  fixtures: (page, limit) => ["fixtures", "list", { page, limit }],
  matches: (page, limit, filters = {}) => ["matches", "list", { page, limit, ...filters }],
  match: (id) => ["matches", "detail", id],
  events: (page, limit, matchId) => ["matchEvents", "list", { page, limit, matchId }],
  event: (id) => ["matchEvents", "detail", id],
  lineups: (matchId) => ["matchLineups", matchId],
  teamStats: (matchId) => ["teamMatchStatistics", matchId],
  playerStats: (matchId) => ["playerMatchStatistics", matchId],
};

/* ─────────────── Jornadas ─────────────── */

export function useFixtures({ page = 1, limit = 20 } = {}) {
  return useQuery({
    queryKey: matchKeys.fixtures(page, limit),
    queryFn: ({ signal }) => fetchFixtures({ page, limit, signal }),
    placeholderData: keepPreviousData,
  });
}

export function useCreateFixture() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: createFixture,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["fixtures"] }),
  });
}

export function useUpdateFixture() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }) => updateFixture(id, input),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["fixtures"] }),
  });
}

export function useDeleteFixture() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: deleteFixture,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["fixtures"] }),
  });
}

/* ─────────────── Partidos ─────────────── */

/**
 * Partidos. Filtros del servidor opcionales (`teamId`, `competitionId`,
 * `stageId`, `fixtureId`, `status`, `dateFrom`, `dateTo`): evitan descargar
 * todos los partidos para filtrar en el navegador. `enabled: false` aplaza.
 */
export function useMatches({ page = 1, limit = 20, enabled = true, ...rest } = {}) {
  const filters = Object.fromEntries(MATCH_FILTERS.filter((k) => rest[k] != null && rest[k] !== "").map((k) => [k, rest[k]]));
  return useQuery({
    queryKey: matchKeys.matches(page, limit, filters),
    queryFn: ({ signal }) => fetchMatches({ page, limit, ...filters, signal }),
    placeholderData: keepPreviousData,
    enabled,
  });
}

export function useMatch(id) {
  return useQuery({
    queryKey: matchKeys.match(id),
    queryFn: ({ signal }) => fetchMatch(id, { signal }),
    enabled: Boolean(id),
  });
}

/* Un cambio de partido afecta también a standings/goleadores (read models del backend). */
const invalidateMatchData = (qc) => {
  qc.invalidateQueries({ queryKey: ["matches"] });
  qc.invalidateQueries({ queryKey: ["standings"] });
  qc.invalidateQueries({ queryKey: ["topScorers"] });
};

export function useCreateMatch() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: createMatch,
    onSuccess: () => invalidateMatchData(qc),
  });
}

export function useUpdateMatch() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }) => updateMatch(id, input),
    onSuccess: () => invalidateMatchData(qc),
  });
}

export function useDeleteMatch() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: deleteMatch,
    onSuccess: () => invalidateMatchData(qc),
  });
}

/* ─────────────── Eventos ─────────────── */

export function useMatchEvents({ page = 1, limit = 20, matchId } = {}) {
  return useQuery({
    queryKey: matchKeys.events(page, limit, matchId),
    queryFn: ({ signal }) => fetchMatchEvents({ page, limit, matchId, signal }),
    placeholderData: keepPreviousData,
  });
}

export function useMatchEvent(id) {
  return useQuery({
    queryKey: matchKeys.event(id),
    queryFn: ({ signal }) => fetchMatchEvent(id, { signal }),
    enabled: Boolean(id),
  });
}

export function useCreateMatchEvent() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: createMatchEvent,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["matchEvents"] });
      qc.invalidateQueries({ queryKey: ["topScorers"] });
    },
  });
}

/* ─────────────── Alineaciones y estadísticas ─────────────── */

export function useMatchLineups(matchId) {
  return useQuery({
    queryKey: matchKeys.lineups(matchId),
    queryFn: ({ signal }) => fetchMatchLineups(matchId, { signal }),
    enabled: Boolean(matchId),
  });
}

export function useTeamMatchStatistics(matchId) {
  return useQuery({
    queryKey: matchKeys.teamStats(matchId),
    queryFn: ({ signal }) => fetchTeamMatchStatistics(matchId, { signal }),
    enabled: Boolean(matchId),
  });
}

export function usePlayerMatchStatistics(matchId) {
  return useQuery({
    queryKey: matchKeys.playerStats(matchId),
    queryFn: ({ signal }) => fetchPlayerMatchStatistics(matchId, { signal }),
    enabled: Boolean(matchId),
  });
}

export function useUpsertTeamMatchStatistic() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: upsertTeamMatchStatistic,
    onSuccess: (_, input) => qc.invalidateQueries({ queryKey: matchKeys.teamStats(input.matchId) }),
  });
}

export function useUpsertPlayerMatchStatistic() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: upsertPlayerMatchStatistic,
    onSuccess: (_, input) => {
      qc.invalidateQueries({ queryKey: matchKeys.playerStats(input.matchId) });
      qc.invalidateQueries({ queryKey: ["topMinutesPlayers"] });
    },
  });
}

/* ─────────────── Edición de eventos y alineaciones ─────────────── */

/* Un evento cambia la lista de eventos y los rankings derivados. */
const invalidateEvents = (qc) => {
  qc.invalidateQueries({ queryKey: ["matchEvents"] });
  qc.invalidateQueries({ queryKey: ["topScorers"] });
  qc.invalidateQueries({ queryKey: ["topAssists"] });
};

export function useUpdateMatchEvent() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }) => updateMatchEvent(id, input),
    onSuccess: () => invalidateEvents(qc),
  });
}

export function useDeleteMatchEvent() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: deleteMatchEvent,
    onSuccess: () => invalidateEvents(qc),
  });
}

export function useCreateMatchLineup() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: createMatchLineup,
    onSuccess: (_, input) => qc.invalidateQueries({ queryKey: matchKeys.lineups(input.matchId) }),
  });
}

/** Editar fila de alineación: recibe { id, matchId, input } (matchId para invalidar). */
export function useUpdateMatchLineup() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }) => updateMatchLineup(id, input),
    onSuccess: (_, { matchId }) => qc.invalidateQueries({ queryKey: matchKeys.lineups(matchId) }),
  });
}

/** Quitar fila de alineación: recibe { id, matchId } (matchId para invalidar). */
export function useDeleteMatchLineup() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id }) => deleteMatchLineup(id),
    onSuccess: (_, { matchId }) => qc.invalidateQueries({ queryKey: matchKeys.lineups(matchId) }),
  });
}

/* ─────────────── Historial de partidos de un jugador ─────────────── */

/**
 * Últimos partidos jugados por un jugador: toma los partidos FINISHED de su
 * equipo (los `last` más recientes) y pide `playerMatchStatistics` de cada uno
 * (la API no tiene consulta por jugador). Devuelve { rows, isLoading } con una
 * fila por partido en el que el jugador tiene estadística, del más reciente al
 * más antiguo: { match, stat }.
 */
export function usePlayerMatchLog(playerId, teamId, { last = 10 } = {}) {
  // Solo los partidos terminados de su equipo (filtros del servidor).
  const matches = useMatches({ page: 1, limit: 200, teamId, status: "FINISHED", enabled: Boolean(teamId) });
  const played = (matches.data?.items ?? [])
    .filter((m) => m.status === "FINISHED" && (m.homeTeamId === teamId || m.awayTeamId === teamId))
    .sort((a, b) => String(b.kickOff ?? "").localeCompare(String(a.kickOff ?? "")))
    .slice(0, last);
  const stats = useQueries({
    queries: played.map((m) => ({
      queryKey: matchKeys.playerStats(m.id),
      queryFn: ({ signal }) => fetchPlayerMatchStatistics(m.id, { signal }),
      enabled: Boolean(playerId && teamId),
    })),
  });
  const rows = played
    .map((match, i) => ({ match, stat: (stats[i]?.data ?? []).find((s) => s.playerId === playerId) }))
    .filter((r) => r.stat);
  return { rows, isLoading: matches.isLoading || stats.some((q) => q.isLoading) };
}
