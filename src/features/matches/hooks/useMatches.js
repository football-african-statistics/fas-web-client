/**
 * Hooks de react-query para jornadas, partidos, eventos, alineaciones y
 * estadísticas de partido (matchesApi.js).
 *
 * Las mutations invalidan la lista correspondiente al completarse, para que la
 * UI se refresque sin trabajo manual. Requieren estar autenticado (SUPER_ADMIN).
 */
import { useMutation, useQuery, useQueryClient, keepPreviousData } from "@tanstack/react-query";
import {
  fetchFixtures,
  createFixture,
  updateFixture,
  deleteFixture,
  fetchMatches,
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
} from "../api/matchesApi";

/** Claves de cache de react-query para partidos. */
export const matchKeys = {
  fixtures: (page, limit) => ["fixtures", "list", { page, limit }],
  matches: (page, limit) => ["matches", "list", { page, limit }],
  match: (id) => ["matches", "detail", id],
  events: (page, limit) => ["matchEvents", "list", { page, limit }],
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

export function useMatches({ page = 1, limit = 20 } = {}) {
  return useQuery({
    queryKey: matchKeys.matches(page, limit),
    queryFn: ({ signal }) => fetchMatches({ page, limit, signal }),
    placeholderData: keepPreviousData,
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

export function useMatchEvents({ page = 1, limit = 20 } = {}) {
  return useQuery({
    queryKey: matchKeys.events(page, limit),
    queryFn: ({ signal }) => fetchMatchEvents({ page, limit, signal }),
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
