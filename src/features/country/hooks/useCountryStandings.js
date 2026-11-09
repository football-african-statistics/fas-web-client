import { useQuery } from "@tanstack/react-query";
import STANDINGS_INDEX from "../data/standingsIndex.json";

/*
 * Clasificaciones reales de la 1.ª división de cada país (Wikipedia,
 * `pnpm data:standings`). El JSON completo se carga bajo demanda; el índice
 * (temporadas, líder, fecha) es ligero y va en el bundle.
 *
 * Forma: { [ISO]: { league, seasons: [{ season, article, url, revid, tables: [{
 *   name, updated, source: { name, url }, rules, marks, rows: [{ pos, team, club,
 *   pld, w, d, l, gf, ga, gd, pts, status?, color?, note?, form? }] }] }] } }
 */

/** { league, seasons, updated, leader } de un país o null. */
export const standingsIndexOf = (iso) => (iso ? STANDINGS_INDEX[String(iso).toUpperCase()] ?? null : null);

export const loadCountryStandings = async (iso) => {
  const { default: all } = await import("../data/standings.json");
  return all[String(iso).toUpperCase()] ?? null;
};

/** Clasificaciones (temporada actual y, si acaba de empezar, la anterior) de un país. */
export function useCountryStandings(iso) {
  return useQuery({
    queryKey: ["countryStandings", iso],
    queryFn: () => loadCountryStandings(iso),
    enabled: Boolean(standingsIndexOf(iso)),
    staleTime: Infinity,
  });
}
