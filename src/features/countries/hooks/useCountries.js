import { useQuery, useMutation, useQueryClient, keepPreviousData } from "@tanstack/react-query";
import {
  fetchCountries,
  fetchCountry,
  fetchContinents,
  fetchContinentMap,
  createContinent,
  updateContinent,
  deleteContinent,
  createCountry,
  updateCountry,
  deleteCountry,
} from "../api/countriesApi";

/** Claves de cache de react-query para este recurso. */
export const countryKeys = {
  all: ["countries"],
  list: (page, limit) => ["countries", "list", { page, limit }],
  detail: (id) => ["countries", "detail", id],
  continents: (page, limit, name) => ["continents", "list", { page, limit, name }],
  continentMap: (continentCode) => ["continentMap", continentCode ?? "all"],
};

/** Lista paginada de países. */
export function useCountries({ page = 1, limit = 20 } = {}) {
  return useQuery({
    queryKey: countryKeys.list(page, limit),
    queryFn: ({ signal }) => fetchCountries({ page, limit, signal }),
    placeholderData: keepPreviousData, // evita parpadeo al cambiar de página
  });
}

/** Un país por id. */
export function useCountry(id) {
  return useQuery({
    queryKey: countryKeys.detail(id),
    queryFn: ({ signal }) => fetchCountry(id, { signal }),
    enabled: Boolean(id),
  });
}

/** Lista paginada de continentes. `name` filtra por nombre (opcional). */
export function useContinents({ page = 1, limit = 20, name } = {}) {
  return useQuery({
    queryKey: countryKeys.continents(page, limit, name),
    queryFn: ({ signal }) => fetchContinents({ page, limit, name, signal }),
    placeholderData: keepPreviousData,
  });
}

/**
 * Países con estadísticas para el mapa (continentMap).
 * `continentCode` opcional (p.ej. "AF"). Ideal para FAS-049 (mapa) y FAS-050 (hover).
 */
export function useContinentMap(continentCode) {
  return useQuery({
    queryKey: countryKeys.continentMap(continentCode),
    queryFn: ({ signal }) => fetchContinentMap({ continentCode, signal }),
  });
}

/* ─────────────── Mutations CRUD (requieren SUPER_ADMIN) ─────────────── */

/** Invalida ambas listas geográficas tras cualquier escritura de continente/país. */
const invalidateGeo = (qc) => {
  qc.invalidateQueries({ queryKey: ["continents"] });
  qc.invalidateQueries({ queryKey: ["countries"] });
  qc.invalidateQueries({ queryKey: ["continentMap"] });
};

export function useCreateContinent() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: createContinent, onSuccess: () => invalidateGeo(qc) });
}

export function useUpdateContinent() {
  const qc = useQueryClient();
  // continentUpdate lleva el id DENTRO del input (no como arg suelto).
  return useMutation({
    mutationFn: ({ id, input }) => updateContinent({ id, ...input }),
    onSuccess: () => invalidateGeo(qc),
  });
}

export function useDeleteContinent() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: deleteContinent, onSuccess: () => invalidateGeo(qc) });
}

export function useCreateCountry() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: createCountry, onSuccess: () => invalidateGeo(qc) });
}

export function useUpdateCountry() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }) => updateCountry(id, input),
    onSuccess: () => invalidateGeo(qc),
  });
}

export function useDeleteCountry() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: deleteCountry, onSuccess: () => invalidateGeo(qc) });
}
