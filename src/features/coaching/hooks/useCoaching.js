/**
 * Hooks de react-query para el dominio de entrenadores (coachingApi.js):
 * entrenadores, historial, atributos tácticos y puntuaciones.
 *
 * Las mutations invalidan la lista correspondiente al completarse, para que la
 * UI se refresque sin trabajo manual. Requieren estar autenticado (SUPER_ADMIN).
 */
import { useMutation, useQuery, useQueryClient, keepPreviousData } from "@tanstack/react-query";
import {
  fetchCoaches,
  fetchCoach,
  createCoach,
  updateCoach,
  deleteCoach,
  fetchCoachHistories,
  fetchCoachHistory,
  createCoachHistory,
  updateCoachHistory,
  deleteCoachHistory,
  fetchTacticalAttributes,
  fetchTacticalAttribute,
  createTacticalAttribute,
  updateTacticalAttribute,
  deleteTacticalAttribute,
  fetchAttributeScores,
  fetchAttributeScore,
  createAttributeScore,
  updateAttributeScore,
  deleteAttributeScore,
  fetchMyCoach,
  linkCoachUser,
} from "../api/coachingApi";

/** Claves de cache de react-query para el dominio de entrenadores. */
export const coachingKeys = {
  coaches: (page, limit) => ["coaches", "list", { page, limit }],
  coach: (id) => ["coaches", "detail", id],
  histories: (page, limit) => ["coachHistories", "list", { page, limit }],
  tacticalAttributes: (page, limit) => ["coachTacticalAttributes", "list", { page, limit }],
  attributeScores: (page, limit) => ["coachAttributeScores", "list", { page, limit }],
  history: (id) => ["coachHistories", "detail", id],
  tacticalAttribute: (id) => ["coachTacticalAttributes", "detail", id],
  attributeScore: (id) => ["coachAttributeScores", "detail", id],
};

/* ─────────────── Entrenadores ─────────────── */

export function useCoaches({ page = 1, limit = 20 } = {}) {
  return useQuery({
    queryKey: coachingKeys.coaches(page, limit),
    queryFn: ({ signal }) => fetchCoaches({ page, limit, signal }),
    placeholderData: keepPreviousData,
  });
}

export function useCoach(id) {
  return useQuery({
    queryKey: coachingKeys.coach(id),
    queryFn: ({ signal }) => fetchCoach(id, { signal }),
    enabled: Boolean(id),
  });
}

export function useCreateCoach() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: createCoach,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["coaches"] }),
  });
}

export function useUpdateCoach() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }) => updateCoach(id, input),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["coaches"] }),
  });
}

export function useDeleteCoach() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: deleteCoach,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["coaches"] }),
  });
}

/* ─────────────── Historial ─────────────── */

export function useCoachHistories({ page = 1, limit = 20 } = {}) {
  return useQuery({
    queryKey: coachingKeys.histories(page, limit),
    queryFn: ({ signal }) => fetchCoachHistories({ page, limit, signal }),
    placeholderData: keepPreviousData,
  });
}

export function useCreateCoachHistory() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: createCoachHistory,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["coachHistories"] }),
  });
}

export function useUpdateCoachHistory() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }) => updateCoachHistory(id, input),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["coachHistories"] }),
  });
}

export function useDeleteCoachHistory() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: deleteCoachHistory,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["coachHistories"] }),
  });
}

/* ─────────────── Atributos tácticos ─────────────── */

export function useTacticalAttributes({ page = 1, limit = 20 } = {}) {
  return useQuery({
    queryKey: coachingKeys.tacticalAttributes(page, limit),
    queryFn: ({ signal }) => fetchTacticalAttributes({ page, limit, signal }),
    placeholderData: keepPreviousData,
  });
}

export function useCreateTacticalAttribute() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: createTacticalAttribute,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["coachTacticalAttributes"] }),
  });
}

export function useUpdateTacticalAttribute() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }) => updateTacticalAttribute(id, input),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["coachTacticalAttributes"] }),
  });
}

export function useDeleteTacticalAttribute() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: deleteTacticalAttribute,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["coachTacticalAttributes"] }),
  });
}

/* ─────────────── Puntuaciones de atributos ─────────────── */

export function useAttributeScores({ page = 1, limit = 20 } = {}) {
  return useQuery({
    queryKey: coachingKeys.attributeScores(page, limit),
    queryFn: ({ signal }) => fetchAttributeScores({ page, limit, signal }),
    placeholderData: keepPreviousData,
  });
}

export function useCreateAttributeScore() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: createAttributeScore,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["coachAttributeScores"] }),
  });
}

export function useUpdateAttributeScore() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }) => updateAttributeScore(id, input),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["coachAttributeScores"] }),
  });
}

export function useDeleteAttributeScore() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: deleteAttributeScore,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["coachAttributeScores"] }),
  });
}

/* ─────────────── Detalle por id ─────────────── */

export function useCoachHistory(id) {
  return useQuery({
    queryKey: coachingKeys.history(id),
    queryFn: ({ signal }) => fetchCoachHistory(id, { signal }),
    enabled: Boolean(id),
  });
}

export function useTacticalAttribute(id) {
  return useQuery({
    queryKey: coachingKeys.tacticalAttribute(id),
    queryFn: ({ signal }) => fetchTacticalAttribute(id, { signal }),
    enabled: Boolean(id),
  });
}

export function useAttributeScore(id) {
  return useQuery({
    queryKey: coachingKeys.attributeScore(id),
    queryFn: ({ signal }) => fetchAttributeScore(id, { signal }),
    enabled: Boolean(id),
  });
}

/* ─────────────── Vínculo cuenta ↔ entrenador ─────────────── */

/** Ficha de entrenador de la cuenta logueada. Solo con sesión de la API (`enabled`). */
export function useMyCoach({ enabled = true } = {}) {
  return useQuery({
    queryKey: ["coaches", "mine"],
    queryFn: ({ signal }) => fetchMyCoach({ signal }),
    enabled,
  });
}

/** Vincular/desvincular cuenta: recibe { coachId, userId } (userId null desvincula). */
export function useLinkCoachUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ coachId, userId }) => linkCoachUser(coachId, userId),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["coaches"] }),
  });
}
