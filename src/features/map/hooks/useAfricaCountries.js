import { useMemo } from "react";
import { useContinentMap } from "../../countries/hooks/useCountries";
import { AFRICA_COUNTRIES } from "../data/africaCountries";

/**
 * Fuente única de verdad de los países africanos para el mapa y la página de
 * país. Fusiona la respuesta real de `continentMap` (clubs/jugadores/divisiones
 * agregados) con el dataset local de los 54 países:
 *
 *  - Arranca del fallback local (garantiza los 54 aunque la API falle).
 *  - Si la API responde, su `slug`/`flagUrl` tienen prioridad, y también sus
 *    contadores salvo que sean el relleno uniforme (ver `hasRealCounters`).
 *
 * Devuelve índices por ISO y por slug, más el origen de los datos.
 */
/**
 * ¿Son reales los contadores de `continentMap`? Desde nov. 2026 la API de dev
 * devuelve el mismo relleno (100 clubes / 200 jugadores / 5 divisiones) para
 * los 54 países, y cada país dos veces. Si todos los países traen la misma
 * terna, se ignoran y se usan los contadores locales.
 */
export function hasRealCounters(rows) {
  const triples = new Set(
    rows
      .filter((r) => r?.isoCode)
      .map((r) => `${r.totalClubs}/${r.totalPlayers}/${r.totalDivisions}`),
  );
  const isos = new Set(rows.map((r) => r?.isoCode).filter(Boolean));
  return isos.size < 2 || triples.size > 1;
}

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
      const useCounters = hasRealCounters(data);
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
          clubs: (useCounters ? stat.totalClubs : null) ?? merged[iso]?.clubs ?? 0,
          players: (useCounters ? stat.totalPlayers : null) ?? merged[iso]?.players ?? 0,
          divisions: (useCounters ? stat.totalDivisions : null) ?? merged[iso]?.divisions ?? 0,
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
