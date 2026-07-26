import { useMemo } from "react";
import { useContinentMap } from "../../countries/hooks/useCountries";
import { AFRICA_COUNTRIES } from "../data/africaCountries";

/**
 * Fuente única de verdad de los países africanos para el mapa y la página de
 * país. Fusiona la respuesta real de `continentMap` (clubs/jugadores/divisiones
 * agregados) con el dataset local de los 54 países:
 *
 *  - Arranca del fallback local (garantiza los 54 aunque la API falle — hoy
 *    `continentMap` responde 500 por Redis).
 *  - Si la API responde, sus contadores y su `slug`/`flagUrl` tienen prioridad.
 *
 * Devuelve índices por ISO y por slug, más el origen de los datos.
 */
export function useAfricaCountries() {
  const { data, isLoading, isError } = useContinentMap("AF");

  const byIso = useMemo(() => {
    // Copia del fallback (los 54 países).
    const merged = {};
    for (const [iso, c] of Object.entries(AFRICA_COUNTRIES)) {
      merged[iso] = { ...c };
    }
    // Sobrescribe con los datos reales cuando existen.
    if (Array.isArray(data)) {
      for (const stat of data) {
        const iso = (stat.isoCode || "").toUpperCase();
        if (!iso) continue;
        merged[iso] = {
          ...(merged[iso] || {}),
          iso,
          name: stat.name ?? merged[iso]?.name,
          slug: stat.slug ?? merged[iso]?.slug,
          flag: merged[iso]?.flag ?? "",
          flagUrl: stat.flagUrl ?? merged[iso]?.flagUrl,
          clubs: stat.totalClubs ?? merged[iso]?.clubs ?? 0,
          players: stat.totalPlayers ?? merged[iso]?.players ?? 0,
          divisions: stat.totalDivisions ?? merged[iso]?.divisions ?? 0,
        };
      }
    }
    return merged;
  }, [data]);

  const bySlug = useMemo(() => {
    const acc = {};
    for (const c of Object.values(byIso)) {
      if (c.slug) acc[c.slug] = c;
    }
    return acc;
  }, [byIso]);

  return {
    byIso,
    bySlug,
    isLoading,
    isError,
    source: Array.isArray(data) && data.length ? "api" : "fallback",
  };
}
