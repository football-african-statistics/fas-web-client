import { useMemo } from "react";
import { leaguesFor } from "../data/countryLeagues";
import { mockClubMatches } from "../data/clubMatches";
import { leagueStats } from "../data/leagueStats";
import { clubPerformance } from "../data/clubPerformance";
import { useCountryStandings, standingsIndexOf } from "./useCountryStandings";
import { useLeagueMatches, matchesIndexOf } from "./useLeagueMatches";
import { useCountrySquads } from "./useCountrySquads";
import { isApiLeague, apiLeagueData } from "../../apiData/data/apiRegistry";

/**
 * Resultados de un club de una liga nacional (más recientes primero):
 * - reales (ESPN) si la fuente tiene partidos suyos;
 * - si no, generados (data/clubMatches.js) cuadrando con su fila de la
 *   clasificación real cuando la hay.
 * `club`: { name, league }. Devuelve { matches, season }.
 */
export const clubMatchesFrom = (club, standings, espn) => {
  // Liga de la API: sus partidos reales (sin generar los que falten).
  if (isApiLeague(club.league)) {
    const api = apiLeagueData(club.league.id)?.matches;
    const own = (api?.matches ?? []).filter((m) => m.status === "FT" && (m.home.club === club.name || m.away.club === club.name));
    return { matches: own.slice().reverse(), season: api?.season ?? club.league.season ?? null };
  }
  const real = (espn?.matches ?? [])
    .filter((m) => m.status === "FT" && (m.home.club === club.name || m.away.club === club.name))
    .slice().reverse();
  if (real.length) return { matches: real, season: espn.season };

  const sn = standings?.league === club.league.id ? standings.seasons[0] : null;
  const table = sn?.tables.find((t) => t.rows.some((r) => r.club === club.name));
  const row = table?.rows.find((r) => r.club === club.name) ?? null;
  const teams = row ? table.rows.map((r) => r.club ?? r.team) : club.league.teams.map(([n]) => n);
  const season = sn?.season ?? club.league.season ?? null;
  return { matches: mockClubMatches({ club: club.name, teams, row, season, updated: table?.updated }), season };
};

/**
 * Resultados de un club. Devuelve { matches, season, isLoading, isError, retry }:
 * `isError` si no se pudieron cargar la clasificación o los partidos del país
 * (antes se mostraba "sin resultados" como si no existieran).
 */
export function useClubMatches(iso, club) {
  const standings = useCountryStandings(iso);
  const espn = useLeagueMatches(iso);
  // Un club de la API no depende de los datos estáticos del país (ya están en el registro).
  const isLoading = !isApiLeague(club?.league) && ((standingsIndexOf(iso) && standings.isLoading) || (matchesIndexOf(iso) && espn.isLoading));
  const isError = !isApiLeague(club?.league) && Boolean(standings.isError || espn.isError);
  const retry = () => { if (standings.isError) standings.refetch(); if (espn.isError) espn.refetch(); };
  if (!club || isLoading) return { matches: [], season: null, isLoading: Boolean(isLoading), isError: false, retry };
  if (isError) return { matches: [], season: null, isLoading: false, isError, retry };
  return { ...clubMatchesFrom(club, standings.data, espn.data), isLoading: false, isError: false, retry };
}

/**
 * Estadísticas de todos los jugadores de una liga (partidos, minutos, goles,
 * asistencias, tarjetas), contadas sobre los partidos de cada club.
 * Devuelve { players, season, isLoading }.
 */
export function useLeagueStats(iso, league) {
  const standings = useCountryStandings(league ? iso : null);
  const espn = useLeagueMatches(league ? iso : null);
  const squads = useCountrySquads(league ? iso : null);
  const isLoading = Boolean(league) && (squads.isLoading || (standingsIndexOf(iso) && standings.isLoading) || (matchesIndexOf(iso) && espn.isLoading));
  const players = useMemo(
    () => (league && !isLoading ? leagueStats(league, (club) => clubMatchesFrom(club, standings.data, espn.data), squads.data) : []),
    [league, isLoading, standings.data, espn.data, squads.data],
  );
  const season = league && !isLoading && league.teams[0] ? clubMatchesFrom({ name: league.teams[0][0], league }, standings.data, espn.data).season : null;
  return { players, season, isLoading };
}

/** Club por nombre en las ligas de un país (para enlazar rivales). */
export const leagueTeamsOf = (iso) => (leaguesFor(iso)?.leagues ?? []).flatMap((l) => l.teams.map(([n]) => n));

/**
 * Perfil de un club frente a los demás de su liga (data/clubPerformance.js),
 * con los mismos partidos que sus fichas. Devuelve { data, isLoading }.
 */
export function useClubPerformance(iso, club) {
  const standings = useCountryStandings(club ? iso : null);
  const espn = useLeagueMatches(club ? iso : null);
  const squads = useCountrySquads(club ? iso : null);
  const isLoading = Boolean(club) && (squads.isLoading || (standingsIndexOf(iso) && standings.isLoading) || (matchesIndexOf(iso) && espn.isLoading));
  // findClub devuelve un objeto nuevo en cada render: se memoriza por nombre y liga.
  const name = club?.name ?? null, league = club?.league ?? null;
  const data = useMemo(
    () => (name && !isLoading ? clubPerformance(name, league, (c) => clubMatchesFrom(c, standings.data, espn.data), squads.data) : null),
    [name, league, isLoading, standings.data, espn.data, squads.data],
  );
  return { data, isLoading };
}
