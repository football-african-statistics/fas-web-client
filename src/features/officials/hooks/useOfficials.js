/**
 * Hooks de react-query para árbitros (officialsApi.js).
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
} from "../api/officialsApi";

/** Claves de cache de react-query para árbitros. */
export const officialKeys = {
  referees: (page, limit) => ["referees", "list", { page, limit }],
  referee: (id) => ["referees", "detail", id],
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
