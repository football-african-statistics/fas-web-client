import { useQuery } from "@tanstack/react-query";
import { apiDataOn, loadApiCountry } from "../data/apiCountryStore";

/**
 * Carga los datos de la API de un país (ligas, clasificación, partidos,
 * plantillas) en el almacén que leen `leaguesFor`, `findClub`, las plantillas y
 * los partidos. Las páginas lo llaman arriba del todo: mientras carga,
 * `isLoading` evita mostrar "no encontrado" para un club que solo está en la API.
 */
export function useApiCountry(iso) {
  const enabled = Boolean(iso) && apiDataOn();
  const q = useQuery({
    queryKey: ["apiCountry", iso],
    queryFn: () => loadApiCountry(iso),
    enabled,
    staleTime: Infinity,
  });
  return { data: q.data ?? null, isLoading: enabled && q.isLoading };
}
