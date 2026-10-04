/**
 * Hooks de react-query para convocatorias de selección (squadsApi.js).
 *
 * Toda mutation invalida las convocatorias del equipo, así que reciben (o
 * devuelven) el `teamId` para saber qué refrescar. Requieren auth (SUPER_ADMIN).
 */
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  fetchSquadCallUps,
  fetchSquadCallUp,
  createSquadCallUp,
  addSquadCallUpPlayer,
  removeSquadCallUpPlayer,
  publishSquadCallUp,
} from "../api/squadsApi";

/** Claves de cache de react-query para convocatorias. */
export const squadKeys = {
  callUps: (teamId, publishedOnly) => ["squadCallUps", teamId, { publishedOnly: Boolean(publishedOnly) }],
  callUp: (id) => ["squadCallUp", id],
};

export function useSquadCallUps(teamId, { publishedOnly = false } = {}) {
  return useQuery({
    queryKey: squadKeys.callUps(teamId, publishedOnly),
    queryFn: ({ signal }) => fetchSquadCallUps(teamId, { publishedOnly: publishedOnly || undefined, signal }),
    enabled: Boolean(teamId),
  });
}

export function useSquadCallUp(id) {
  return useQuery({
    queryKey: squadKeys.callUp(id),
    queryFn: ({ signal }) => fetchSquadCallUp(id, { signal }),
    enabled: Boolean(id),
  });
}

const invalidateTeam = (qc, teamId) => {
  qc.invalidateQueries({ queryKey: ["squadCallUps", teamId] });
  qc.invalidateQueries({ queryKey: ["squadCallUp"] });
};

export function useCreateSquadCallUp() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: createSquadCallUp,
    onSuccess: (_, input) => invalidateTeam(qc, input.teamId),
  });
}

/** Añadir jugador: recibe AddCallUpPlayerInput; devuelve la convocatoria (con su teamId). */
export function useAddSquadCallUpPlayer() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: addSquadCallUpPlayer,
    onSuccess: (callUp) => invalidateTeam(qc, callUp?.teamId),
  });
}

/** Quitar jugador: recibe { callUpPlayerId, teamId } (teamId para invalidar). */
export function useRemoveSquadCallUpPlayer() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ callUpPlayerId }) => removeSquadCallUpPlayer(callUpPlayerId),
    onSuccess: (_, { teamId }) => invalidateTeam(qc, teamId),
  });
}

/** Publicar: recibe el id; devuelve la convocatoria publicada (con su teamId). */
export function usePublishSquadCallUp() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: publishSquadCallUp,
    onSuccess: (callUp) => invalidateTeam(qc, callUp?.teamId),
  });
}
