import { useQuery } from "@tanstack/react-query";

/** Convocatoria actual de una selección (nationalSquads.json, cargado bajo demanda). */
export function useNationalSquad(iso, gender) {
  return useQuery({
    queryKey: ["nationalSquad", iso, gender],
    queryFn: async () => {
      const { default: squads } = await import("../data/nationalSquads.json");
      return squads[iso]?.[gender] ?? null;
    },
    enabled: Boolean(iso && gender),
    staleTime: Infinity,
  });
}

/** Todos los convocados de las selecciones de un sexo: [{ iso, ...jugador }] (carga diferida). */
export function useNationalSquads(gender) {
  return useQuery({
    queryKey: ["nationalSquads", gender],
    queryFn: async () => {
      const { default: squads } = await import("../data/nationalSquads.json");
      return Object.entries(squads).flatMap(([iso, byGender]) => (byGender?.[gender]?.players ?? []).map((p) => ({ iso, ...p })));
    },
    enabled: Boolean(gender),
    staleTime: Infinity,
  });
}
