/**
 * Hooks de react-query para estadísticas por temporada (statsApi.js) y la
 * resolución de la temporada "actual".
 */
import { useQuery } from "@tanstack/react-query";
import { fetchPlayerSeasonStats, fetchTeamSeasonAverages } from "../api/statsApi";
import { useSeasons } from "../../competitions/hooks/useCompetitions";

/** Claves de cache de react-query para estadísticas. */
export const statsKeys = {
  playerSeason: (seasonId, playerId) => ["playerSeasonStats", seasonId, playerId],
  teamSeason: (seasonId, teamId) => ["teamSeasonAverages", seasonId, teamId],
};

/**
 * Temporada actual: la activa con fecha de inicio más reciente (o, si no hay
 * ninguna activa, la más reciente). null si no hay temporadas.
 */
export const pickCurrentSeason = (seasons) =>
  [...(seasons ?? [])].sort((a, b) => {
    if (Boolean(a.isActive) !== Boolean(b.isActive)) return a.isActive ? -1 : 1;
    return String(b.startDate ?? "").localeCompare(String(a.startDate ?? ""));
  })[0] ?? null;

export function useCurrentSeason() {
  const seasons = useSeasons({ page: 1, limit: 100 });
  return { season: pickCurrentSeason(seasons.data?.items), isLoading: seasons.isLoading };
}

export function usePlayerSeasonStats(seasonId, playerId) {
  return useQuery({
    queryKey: statsKeys.playerSeason(seasonId, playerId),
    queryFn: ({ signal }) => fetchPlayerSeasonStats(seasonId, playerId, { signal }),
    enabled: Boolean(seasonId && playerId),
  });
}

export function useTeamSeasonAverages(seasonId, teamId) {
  return useQuery({
    queryKey: statsKeys.teamSeason(seasonId, teamId),
    queryFn: ({ signal }) => fetchTeamSeasonAverages(seasonId, teamId, { signal }),
    enabled: Boolean(seasonId && teamId),
  });
}
