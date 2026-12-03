/**
 * Lecturas de la API para alimentar las páginas del menú principal (país,
 * liga, club, jugador, partido) con el mismo diseño que los datos estáticos.
 *
 * Las relaciones vienen anidadas (`homeTeam`, `team`, `player`…): no hace falta
 * descargar las listas completas de equipos y jugadores para poner nombres.
 *
 * Particularidades de la API de dev (nov. 2026): `stages(competitionId:)`,
 * `fixtures(stageId:)` y `matchEvents(matchId:)` responden BAD_REQUEST, así
 * que fases y eventos se piden enteros y se filtran aquí. `standings` exige
 * `stageId: ID!`.
 */
import { graphqlRequest } from "../../../lib/graphqlClient";

const TEAM_REF = `id name slug logoUrl`;

const COUNTRY_COMPETITIONS = `
  query ApiCountryCompetitions($countryCode: String, $international: Boolean) {
    competitions(page: 1, limit: 100, countryCode: $countryCode, international: $international) {
      items { id name code competitionType divisionLevel countryCode gender seasonId logoUrl }
    }
  }
`;

const STAGES_AND_SEASONS = `
  query ApiStagesAndSeasons {
    stages(page: 1, limit: 500) {
      items { id competitionId name stageType sortOrder promotionSpots relegationSpots }
    }
    seasons(page: 1, limit: 50) { items { id name } }
  }
`;

const COMPETITION_MATCHES = `
  query ApiCompetitionMatches($competitionId: ID) {
    matches(page: 1, limit: 500, competitionId: $competitionId) {
      items {
        id fixtureId kickOff status homeScore awayScore homePenalties awayPenalties stadiumId attendance
        homeTeam { ${TEAM_REF} }
        awayTeam { ${TEAM_REF} }
      }
    }
  }
`;

const STAGE_STANDINGS = `
  query ApiStageStandings($stageId: ID!) {
    standings(stageId: $stageId) {
      position played won drawn lost goalsFor goalsAgainst goalDifference points group
      team { ${TEAM_REF} }
    }
  }
`;

const TEAM_PLAYERS = `
  query ApiTeamPlayers($teamId: ID) {
    players(page: 1, limit: 100, teamId: $teamId) {
      items {
        id firstName lastName dateOfBirth nationality position shirtNumber heightCm weightKg
        preferredFoot imageUrl marketValue isCaptain isActive teamId
      }
    }
  }
`;

const SUPPORT_DATA = `
  query ApiSupportData {
    coaches(page: 1, limit: 500) { items { id firstName lastName dateOfBirth nationality languages licenseType contractUntil currentTeamId } }
    stadiums(page: 1, limit: 500) { items { id name capacity city { name } } }
    matchEvents(page: 1, limit: 1000) {
      items { id matchId eventType minute addedTime playerId secondaryPlayerId teamId }
    }
  }
`;

const ALL_COMPETITIONS = `
  query ApiAllCompetitions {
    competitions(page: 1, limit: 200, international: false) { items { id countryCode } }
  }
`;

/** Competiciones nacionales de un país (ISO alpha-2). */
export async function fetchCountryCompetitions(countryCode, { signal } = {}) {
  const data = await graphqlRequest(COUNTRY_COMPETITIONS, { countryCode, international: false }, { signal });
  return data.competitions?.items ?? [];
}

/** Todas las fases y temporadas (la API no filtra fases por competición). */
export async function fetchStagesAndSeasons({ signal } = {}) {
  const data = await graphqlRequest(STAGES_AND_SEASONS, {}, { signal });
  return { stages: data.stages?.items ?? [], seasons: data.seasons?.items ?? [] };
}

/** Partidos de una competición con sus dos equipos. */
export async function fetchCompetitionMatches(competitionId, { signal } = {}) {
  const data = await graphqlRequest(COMPETITION_MATCHES, { competitionId }, { signal });
  return data.matches?.items ?? [];
}

/** Clasificación de una fase con el equipo de cada fila. */
export async function fetchStageStandings(stageId, { signal } = {}) {
  const data = await graphqlRequest(STAGE_STANDINGS, { stageId }, { signal });
  return data.standings ?? [];
}

/** Jugadores de un equipo. */
export async function fetchTeamPlayers(teamId, { signal } = {}) {
  const data = await graphqlRequest(TEAM_PLAYERS, { teamId }, { signal });
  return data.players?.items ?? [];
}

/** Entrenadores, estadios y eventos (todos: la API no filtra eventos por partido). */
export async function fetchSupportData({ signal } = {}) {
  const data = await graphqlRequest(SUPPORT_DATA, {}, { signal });
  return {
    coaches: data.coaches?.items ?? [],
    stadiums: data.stadiums?.items ?? [],
    events: data.matchEvents?.items ?? [],
  };
}

/** Países (ISO) que tienen competiciones nacionales en la API. */
export async function fetchApiCountryCodes({ signal } = {}) {
  const data = await graphqlRequest(ALL_COMPETITIONS, {}, { signal });
  return [...new Set((data.competitions?.items ?? []).map((c) => String(c.countryCode ?? "").toUpperCase()).filter(Boolean))];
}
