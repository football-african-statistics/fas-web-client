/**
 * Hook de react-query para la búsqueda global (searchApi.js).
 */
import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { globalSearch } from "../api/searchApi";

/** Búsqueda de jugadores, equipos y entrenadores (no consulta con menos de 2 caracteres). */
export function useGlobalSearch(query, { limit = 10 } = {}) {
  const q = String(query ?? "").trim();
  return useQuery({
    queryKey: ["search", q, limit],
    queryFn: ({ signal }) => globalSearch(q, { limit, signal }),
    enabled: q.length >= 2,
    placeholderData: keepPreviousData,
  });
}
