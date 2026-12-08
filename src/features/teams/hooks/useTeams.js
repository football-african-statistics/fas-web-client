/**
 * Hooks de react-query para equipos y equipos destacados (teamsApi.js).
 *
 * Las mutations invalidan la lista correspondiente al completarse, para que la
 * UI se refresque sin trabajo manual. Requieren estar autenticado (SUPER_ADMIN).
 */
import { useMutation, useQuery, useQueryClient, keepPreviousData } from "@tanstack/react-query";
import {
  fetchTeams,
  fetchAllTeams,
  fetchTeam,
  createTeam,
  updateTeam,
  deleteTeam,
  fetchFeaturedTeams,
  fetchFeaturedTeam,
  createFeaturedTeam,
  updateFeaturedTeam,
  deleteFeaturedTeam,
  fetchNationalTeamSquad,
  fetchMyTeams,
  linkTeamUser,
} from "../api/teamsApi";

/** Claves de cache de react-query para equipos. */
export const teamKeys = {
  teams: (page, limit) => ["teams", "list", { page, limit }],
  allTeams: () => ["teams", "all"],
  team: (id) => ["teams", "detail", id],
  featuredTeams: (page, limit) => ["featuredTeams", "list", { page, limit }],
  featuredTeam: (id) => ["featuredTeams", "detail", id],
  nationalSquad: (teamId) => ["nationalTeamSquad", teamId],
};

/* ─────────────── Equipos ─────────────── */

export function useTeams({ page = 1, limit = 20, isNationalTeam } = {}) {
  return useQuery({
    queryKey: [...teamKeys.teams(page, limit), isNationalTeam],
    queryFn: ({ signal }) => fetchTeams({ page, limit, isNationalTeam, signal }),
    placeholderData: keepPreviousData,
  });
}

/** Catálogo completo para selectores y resolución id→nombre. */
export function useAllTeams() {
  return useQuery({
    queryKey: teamKeys.allTeams(),
    queryFn: ({ signal }) => fetchAllTeams({ signal }),
    staleTime: 5 * 60 * 1000,
    placeholderData: keepPreviousData,
  });
}

export function useTeam(id) {
  return useQuery({
    queryKey: teamKeys.team(id),
    queryFn: ({ signal }) => fetchTeam(id, { signal }),
    enabled: Boolean(id),
  });
}

export function useCreateTeam() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: createTeam,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["teams"] }),
  });
}

export function useUpdateTeam() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }) => updateTeam(id, input),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["teams"] }),
  });
}

export function useDeleteTeam() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: deleteTeam,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["teams"] }),
  });
}

/* ─────────────── Equipos destacados ─────────────── */

export function useFeaturedTeams({ page = 1, limit = 20 } = {}) {
  return useQuery({
    queryKey: teamKeys.featuredTeams(page, limit),
    queryFn: ({ signal }) => fetchFeaturedTeams({ page, limit, signal }),
    placeholderData: keepPreviousData,
  });
}

export function useFeaturedTeam(id) {
  return useQuery({
    queryKey: teamKeys.featuredTeam(id),
    queryFn: ({ signal }) => fetchFeaturedTeam(id, { signal }),
    enabled: Boolean(id),
  });
}

export function useCreateFeaturedTeam() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: createFeaturedTeam,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["featuredTeams"] }),
  });
}

export function useUpdateFeaturedTeam() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }) => updateFeaturedTeam(id, input),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["featuredTeams"] }),
  });
}

export function useDeleteFeaturedTeam() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: deleteFeaturedTeam,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["featuredTeams"] }),
  });
}

/* ─────────────── Plantilla de selección nacional ─────────────── */

export function useNationalTeamSquad(teamId) {
  return useQuery({
    queryKey: teamKeys.nationalSquad(teamId),
    queryFn: ({ signal }) => fetchNationalTeamSquad(teamId, { signal }),
    enabled: Boolean(teamId),
  });
}

/* ─────────────── Vínculo cuenta ↔ equipo ─────────────── */

/** Equipos de la cuenta logueada. Solo con sesión de la API (`enabled`). */
export function useMyTeams({ enabled = true } = {}) {
  return useQuery({
    queryKey: ["teams", "mine"],
    queryFn: ({ signal }) => fetchMyTeams({ signal }),
    enabled,
  });
}

/** Vincular/desvincular cuenta: recibe { teamId, userId } (userId null desvincula). */
export function useLinkTeamUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ teamId, userId }) => linkTeamUser(teamId, userId),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["teams"] }),
  });
}
