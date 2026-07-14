/**
 * Hooks de react-query para las entidades de ubicación (locationsApi.js):
 * ciudades y estadios (queries + CRUD).
 *
 * Las mutations invalidan la lista correspondiente al completarse, para que la
 * UI se refresque sin trabajo manual. Requieren estar autenticado (SUPER_ADMIN).
 */
import { useMutation, useQuery, useQueryClient, keepPreviousData } from "@tanstack/react-query";
import {
  fetchCities,
  fetchCity,
  createCity,
  updateCity,
  deleteCity,
  fetchStadiums,
  fetchStadium,
  createStadium,
  updateStadium,
  deleteStadium,
} from "../api/locationsApi";

/** Claves de cache de react-query para ubicaciones. */
export const locationKeys = {
  cities: (page, limit) => ["cities", "list", { page, limit }],
  city: (id) => ["cities", "detail", id],
  stadiums: (page, limit) => ["stadiums", "list", { page, limit }],
  stadium: (id) => ["stadiums", "detail", id],
};

/* ─────────────── Ciudades ─────────────── */

export function useCities({ page = 1, limit = 20 } = {}) {
  return useQuery({
    queryKey: locationKeys.cities(page, limit),
    queryFn: ({ signal }) => fetchCities({ page, limit, signal }),
    placeholderData: keepPreviousData,
  });
}

export function useCity(id) {
  return useQuery({
    queryKey: locationKeys.city(id),
    queryFn: ({ signal }) => fetchCity(id, { signal }),
    enabled: Boolean(id),
  });
}

export function useCreateCity() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: createCity,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["cities"] }),
  });
}

export function useUpdateCity() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }) => updateCity(id, input),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["cities"] }),
  });
}

export function useDeleteCity() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: deleteCity,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["cities"] }),
  });
}

/* ─────────────── Estadios ─────────────── */

export function useStadiums({ page = 1, limit = 20 } = {}) {
  return useQuery({
    queryKey: locationKeys.stadiums(page, limit),
    queryFn: ({ signal }) => fetchStadiums({ page, limit, signal }),
    placeholderData: keepPreviousData,
  });
}

export function useStadium(id) {
  return useQuery({
    queryKey: locationKeys.stadium(id),
    queryFn: ({ signal }) => fetchStadium(id, { signal }),
    enabled: Boolean(id),
  });
}

export function useCreateStadium() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: createStadium,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["stadiums"] }),
  });
}

export function useUpdateStadium() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }) => updateStadium(id, input),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["stadiums"] }),
  });
}

export function useDeleteStadium() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: deleteStadium,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["stadiums"] }),
  });
}
