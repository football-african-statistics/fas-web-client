/**
 * Hooks de react-query para jugadores (playersApi.js).
 *
 * Las mutations invalidan la lista al completarse, para que la UI se refresque
 * sin trabajo manual. Requieren estar autenticado (SUPER_ADMIN).
 */
import { useMutation, useQuery, useQueryClient, keepPreviousData } from "@tanstack/react-query";
import {
  fetchPlayers,
  fetchPlayer,
  createPlayer,
  updatePlayer,
  deletePlayer,
  fetchMyPlayer,
  linkPlayerUser,
} from "../api/playersApi";

/** Claves de cache de react-query para jugadores. */
export const playerKeys = {
  players: (page, limit, filters = {}) => ["players", "list", { page, limit, ...filters }],
  player: (id) => ["players", "detail", id],
};

export function usePlayers({ page = 1, limit = 20, name, teamId, nationality, position } = {}) {
  const filters = { name: name || null, teamId: teamId || null, nationality: nationality || null, position: position || null };
  return useQuery({
    queryKey: playerKeys.players(page, limit, filters),
    queryFn: ({ signal }) => fetchPlayers({ page, limit, ...filters, signal }),
    placeholderData: keepPreviousData,
  });
}

export function usePlayer(id) {
  return useQuery({
    queryKey: playerKeys.player(id),
    queryFn: ({ signal }) => fetchPlayer(id, { signal }),
    enabled: Boolean(id),
  });
}

export function useCreatePlayer() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: createPlayer,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["players"] }),
  });
}

export function useUpdatePlayer() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }) => updatePlayer(id, input),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["players"] }),
  });
}

export function useDeletePlayer() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: deletePlayer,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["players"] }),
  });
}

/* ─────────────── Vínculo cuenta ↔ jugador ─────────────── */

/** Ficha de jugador de la cuenta logueada. Solo con sesión de la API (`enabled`). */
export function useMyPlayer({ enabled = true } = {}) {
  return useQuery({
    queryKey: ["players", "mine"],
    queryFn: ({ signal }) => fetchMyPlayer({ signal }),
    enabled,
  });
}

/** Vincular/desvincular cuenta: recibe { playerId, userId } (userId null desvincula). */
export function useLinkPlayerUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ playerId, userId }) => linkPlayerUser(playerId, userId),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["players"] }),
  });
}
