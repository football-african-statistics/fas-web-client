/**
 * Estadísticas agregadas por temporada de la API GraphQL (read models del
 * backend, calculados a partir de las estadísticas de partido).
 * Documentos GraphQL + funciones de request (sin React). Solo lectura.
 *
 * NOTE: `playerSeasonStats` no aparece en la documentación publicada
 * (api.fas-dev.site/docs) pero sí en el schema real (introspección).
 */
import { graphqlRequest } from "../../../lib/graphqlClient";

const PLAYER_SEASON_STATS_QUERY = `
  query PlayerSeasonStats($seasonId: ID!, $playerId: ID!) {
    playerSeasonStats(seasonId: $seasonId, playerId: $playerId) {
      seasonId
      playerId
      appearances
      totalMinutes
      totalGoals
      totalAssists
      totalYellowCards
      totalRedCards
      totalShotsOnTarget
      avgPassesCompleted
      avgDistanceKm
    }
  }
`;

const TEAM_SEASON_AVERAGES_QUERY = `
  query TeamSeasonAverages($seasonId: ID!, $teamId: ID!) {
    teamSeasonAverages(seasonId: $seasonId, teamId: $teamId) {
      seasonId
      teamId
      matchesCounted
      avgPossession
      avgTotalShots
      avgShotsOnTarget
      avgCorners
      avgFouls
      avgOffsides
    }
  }
`;

/** Totales de un jugador en una temporada (apariciones, minutos, goles…). */
export async function fetchPlayerSeasonStats(seasonId, playerId, { signal } = {}) {
  const data = await graphqlRequest(PLAYER_SEASON_STATS_QUERY, { seasonId, playerId }, { signal });
  return data.playerSeasonStats;
}

/** Medias de un equipo en una temporada (posesión, tiros, córners…). */
export async function fetchTeamSeasonAverages(seasonId, teamId, { signal } = {}) {
  const data = await graphqlRequest(TEAM_SEASON_AVERAGES_QUERY, { seasonId, teamId }, { signal });
  return data.teamSeasonAverages;
}
