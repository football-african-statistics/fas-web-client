import { useMemo } from "react";
import { useContinentMap } from "../../countries/hooks/useCountries";
import { AFRICA_COUNTRIES } from "../data/africaCountries";

/**
 * Fusiona la identidad local de los 54 países con el read model CountryStats.
 *
 * `totalClubs`, `totalPlayers` y `totalDivisions` pueden ser null cuando la
 * fuente aún no está verificada. En ese caso no se sustituyen por los valores
 * mock locales: se muestran como desconocidos (N/D) en la UI.
 *
 * `topDivisionClubs` es una métrica distinta y sí puede estar verificada.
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
    const merged = {};
    for (const [iso, c] of Object.entries(AFRICA_COUNTRIES)) {
      merged[iso] = { ...c };
    }
    if (Array.isArray(data)) {
      for (const stat of data) {
        const iso = (stat.isoCode || "").toUpperCase();
        if (!iso) continue;
        const hasVerifiedMetrics = stat.totalClubs != null;
        merged[iso] = {
          ...(merged[iso] || {}),
          iso,
          name: stat.name ?? merged[iso]?.name,
          slug: stat.slug ?? merged[iso]?.slug,
          flag: merged[iso]?.flag ?? "",
          flagUrl: stat.flagUrl ?? merged[iso]?.flagUrl,
          // null = unknown, not zero. Do not replace with mock counters.
          clubs: hasVerifiedMetrics ? stat.totalClubs : null,
          players: hasVerifiedMetrics ? stat.totalPlayers : null,
          divisions: stat.totalDivisions ?? null,
          topDivisionClubs: stat.topDivisionClubs ?? null,
          metricsVerified: hasVerifiedMetrics,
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