/**
 * Hooks de react-query para árbitros, designaciones, evaluaciones e historial
 * (officialsApi.js).
 *
 * Las mutations invalidan la lista al completarse, para que la UI se refresque
 * sin trabajo manual. Requieren estar autenticado (SUPER_ADMIN).
 */
import { useMutation, useQuery, useQueryClient, keepPreviousData } from "@tanstack/react-query";
import {
  fetchReferees,
  fetchReferee,
  createReferee,
  updateReferee,
  deleteReferee,
  fetchMatchRefereeCrew,
  assignReferee,
  removeRefereeAssignment,
  publishRefereeCrew,
  fetchRefereeEvaluations,
  fetchRefereeEvaluationSummary,
  fetchRefereeMatchHistory,
  createRefereeEvaluation,
  fetchMyReferee,
  linkRefereeUser,
  updateRefereeEvaluation,
  deleteRefereeEvaluation,
} from "../api/officialsApi";

/** Claves de cache de react-query para árbitros. */
export const officialKeys = {
  referees: (page, limit) => ["referees", "list", { page, limit }],
  referee: (id) => ["referees", "detail", id],
  crew: (matchId) => ["matchRefereeCrew", matchId],
  evaluations: (refereeId) => ["refereeEvaluations", refereeId],
  summary: (refereeId) => ["refereeEvaluationSummary", refereeId],
  history: (refereeId) => ["refereeMatchHistory", refereeId],
};

export function useReferees({ page = 1, limit = 20 } = {}) {
  return useQuery({
    queryKey: officialKeys.referees(page, limit),
    queryFn: ({ signal }) => fetchReferees({ page, limit, signal }),
    placeholderData: keepPreviousData,
  });
}

export function useReferee(id) {
  return useQuery({
    queryKey: officialKeys.referee(id),
    queryFn: ({ signal }) => fetchReferee(id, { signal }),
    enabled: Boolean(id),
  });
}

export function useCreateReferee() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: createReferee,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["referees"] }),
  });
}

export function useUpdateReferee() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }) => updateReferee(id, input),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["referees"] }),
  });
}

export function useDeleteReferee() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: deleteReferee,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["referees"] }),
  });
}

/* ─────────────── Designaciones (terna por partido) ─────────────── */

export function useMatchRefereeCrew(matchId) {
  return useQuery({
    queryKey: officialKeys.crew(matchId),
    queryFn: ({ signal }) => fetchMatchRefereeCrew(matchId, { signal }),
    enabled: Boolean(matchId),
  });
}

/* Una designación cambia la terna del partido y el historial del árbitro. */
const invalidateCrew = (qc, matchId) => {
  qc.invalidateQueries({ queryKey: officialKeys.crew(matchId) });
  qc.invalidateQueries({ queryKey: ["refereeMatchHistory"] });
};

export function useAssignReferee() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: assignReferee,
    onSuccess: (_, input) => invalidateCrew(qc, input.matchId),
  });
}

/** Quitar designación: recibe { id, matchId } (matchId solo para invalidar la terna). */
export function useRemoveRefereeAssignment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id }) => removeRefereeAssignment(id),
    onSuccess: (_, { matchId }) => invalidateCrew(qc, matchId),
  });
}

export function usePublishRefereeCrew() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: publishRefereeCrew,
    onSuccess: (_, matchId) => invalidateCrew(qc, matchId),
  });
}

/* ─────────────── Evaluaciones e historial ─────────────── */

export function useRefereeEvaluations(refereeId) {
  return useQuery({
    queryKey: officialKeys.evaluations(refereeId),
    queryFn: ({ signal }) => fetchRefereeEvaluations(refereeId, { signal }),
    enabled: Boolean(refereeId),
  });
}

export function useRefereeEvaluationSummary(refereeId) {
  return useQuery({
    queryKey: officialKeys.summary(refereeId),
    queryFn: ({ signal }) => fetchRefereeEvaluationSummary(refereeId, { signal }),
    enabled: Boolean(refereeId),
  });
}

export function useRefereeMatchHistory(refereeId) {
  return useQuery({
    queryKey: officialKeys.history(refereeId),
    queryFn: ({ signal }) => fetchRefereeMatchHistory(refereeId, { signal }),
    enabled: Boolean(refereeId),
  });
}

export function useCreateRefereeEvaluation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: createRefereeEvaluation,
    onSuccess: (_, input) => {
      qc.invalidateQueries({ queryKey: officialKeys.evaluations(input.refereeId) });
      qc.invalidateQueries({ queryKey: officialKeys.summary(input.refereeId) });
    },
  });
}

/* Una evaluación cambia la lista y las medias del árbitro. */
const invalidateEvaluations = (qc, refereeId) => {
  qc.invalidateQueries({ queryKey: officialKeys.evaluations(refereeId) });
  qc.invalidateQueries({ queryKey: officialKeys.summary(refereeId) });
};

/** Editar evaluación: recibe { id, refereeId, input } (refereeId para invalidar). */
export function useUpdateRefereeEvaluation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }) => updateRefereeEvaluation(id, input),
    onSuccess: (_, { refereeId }) => invalidateEvaluations(qc, refereeId),
  });
}

/** Borrar evaluación: recibe { id, refereeId } (refereeId para invalidar). */
export function useDeleteRefereeEvaluation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id }) => deleteRefereeEvaluation(id),
    onSuccess: (_, { refereeId }) => invalidateEvaluations(qc, refereeId),
  });
}

/* ─────────────── Vínculo cuenta ↔ árbitro ─────────────── */

/** Ficha de árbitro de la cuenta logueada. Solo con sesión de la API (`enabled`). */
export function useMyReferee({ enabled = true } = {}) {
  return useQuery({
    queryKey: ["referees", "mine"],
    queryFn: ({ signal }) => fetchMyReferee({ signal }),
    enabled,
  });
}

/** Vincular/desvincular cuenta: recibe { refereeId, userId } (userId null desvincula). */
export function useLinkRefereeUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ refereeId, userId }) => linkRefereeUser(refereeId, userId),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["referees"] }),
  });
}
