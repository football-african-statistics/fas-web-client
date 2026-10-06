import { useQuery } from "@tanstack/react-query";
import MATCHES_INDEX from "../data/matchesIndex.json";

/*
 * Partidos de las ligas nacionales que publica ESPN (`pnpm data:matches`):
 * resultados (con goles y tarjetas cuando la fuente los da) y próximos
 * partidos. El JSON completo se carga bajo demanda; el índice va en el bundle.
 */

/** { league, season, played, upcoming, scorers } de un país o null. */
export const matchesIndexOf = (iso) => (iso ? MATCHES_INDEX[String(iso).toUpperCase()] ?? null : null);

export const loadLeagueMatches = async (iso) => {
  const { default: all } = await import("../data/matches.json");
  return all[String(iso).toUpperCase()] ?? null;
};

export function useLeagueMatches(iso) {
  return useQuery({
    queryKey: ["leagueMatches", iso],
    queryFn: () => loadLeagueMatches(iso),
    enabled: Boolean(matchesIndexOf(iso)),
    staleTime: Infinity,
  });
}

/** Resultados (más recientes primero). */
export const resultsOf = (data) => (data?.matches ?? []).filter((m) => m.status === "FT").slice().reverse();

/** Próximos partidos (y aplazados), por fecha. */
export const fixturesOf = (data) => (data?.matches ?? []).filter((m) => m.status === "NS" || m.status === "PST");

/**
 * Goleadores de la temporada más reciente que los tenga: Wikipedia (tabla de la
 * temporada) o ESPN (calculados con los goles de cada partido).
 */
export const scorersFor = (standings, matches) => {
  const wiki = (standings?.seasons ?? []).find((s) => s.scorers?.length);
  const candidates = [
    wiki && { season: wiki.season, rows: wiki.scorers, source: { name: "Wikipedia", url: wiki.url } },
    matches?.scorers?.length && { season: matches.season, rows: matches.scorers, source: matches.source, computed: true },
  ].filter(Boolean);
  const year = (s) => Number(String(s ?? "").slice(0, 4)) || 0;
  return candidates.sort((a, b) => year(b.season) - year(a.season))[0] ?? null;
};
