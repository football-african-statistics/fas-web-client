/**
 * Acceso a jornadas (fixtures), partidos, eventos, alineaciones y estadísticas
 * de partido de la API GraphQL. Documentos GraphQL + funciones de request (sin React).
 *
 * Relaciones: Fixture -> Stage (jornada N de una fase); Match -> Fixture +
 * Team (local/visitante) + Stadium/Referee opcionales; MatchEvent -> Match.
 * Las mutations requieren Bearer token (auth: true) y rol SUPER_ADMIN.
 * Los *Update reciben solo `input` (el id va dentro).
 */
import { graphqlRequest } from "../../../lib/graphqlClient";
import { normalizeDates } from "../../../lib/dateTime";

/* ─────────────── Valores admitidos por el backend ─────────────── */

/** MatchType.status */
export const MATCH_STATUSES = ["SCHEDULED", "LIVE", "FINISHED", "POSTPONED", "CANCELLED"];

/** MatchEventType.eventType */
export const MATCH_EVENT_TYPES = ["GOAL", "PENALTY", "OWN_GOAL", "YELLOW_CARD", "RED_CARD", "SUBSTITUTION", "ASSIST"];

/* ─────────────── Fragmentos de campos ─────────────── */

const FIXTURE_FIELDS = `
  id
  stageId
  matchdayNumber
  label
  scheduledDate
  createdAt
`;

const MATCH_FIELDS = `
  id
  fixtureId
  homeTeamId
  awayTeamId
  homeTeam { id name }
  awayTeam { id name }
  stadiumId
  refereeId
  kickOff
  homeScore
  awayScore
  homeScoreEt
  awayScoreEt
  homePenalties
  awayPenalties
  status
  attendance
  createdAt
  updatedAt
`;

const MATCH_EVENT_FIELDS = `
  id
  matchId
  eventType
  minute
  addedTime
  playerId
  secondaryPlayerId
  teamId
  notes
  createdAt
`;

const TEAM_STAT_FIELDS = `
  id
  matchId
  teamId
  possession
  totalShots
  shotsOnTarget
  corners
  fouls
  offsides
  updatedAt
`;

const PLAYER_STAT_FIELDS = `
  id
  matchId
  playerId
  teamId
  minutesPlayed
  goals
  assists
  shotsOnTarget
  shotsOffTarget
  passesCompleted
  passesTotal
  foulsCommitted
  foulsDrawn
  yellowCards
  redCards
  distanceCoveredKm
  dataTier
`;

const META_FIELDS = `total page limit totalPages hasNextPage hasPreviousPage`;

/* ─────────────── Jornadas (fixtures) ─────────────── */

const FIXTURES_QUERY = `
  query Fixtures($page: Int, $limit: Int) {
    fixtures(page: $page, limit: $limit) {
      items { ${FIXTURE_FIELDS} }
      meta { ${META_FIELDS} }
    }
  }
`;

const FIXTURE_QUERY = `
  query Fixture($id: ID!) {
    fixture(id: $id) { ${FIXTURE_FIELDS} }
  }
`;

const FIXTURE_CREATE = `
  mutation FixtureCreate($input: CreateFixtureInput!) {
    fixtureCreate(input: $input) { ${FIXTURE_FIELDS} }
  }
`;

const FIXTURE_UPDATE = `
  mutation FixtureUpdate($input: UpdateFixtureInput!) {
    fixtureUpdate(input: $input) { ${FIXTURE_FIELDS} }
  }
`;

const FIXTURE_DELETE = `
  mutation FixtureDelete($id: ID!) {
    fixtureDelete(id: $id)
  }
`;

/** Lista paginada de jornadas. Devuelve { items, meta }. */
export async function fetchFixtures({ page = 1, limit = 20, signal } = {}) {
  const data = await graphqlRequest(FIXTURES_QUERY, { page, limit }, { signal });
  return data.fixtures;
}

/** Una jornada por id. */
export async function fetchFixture(id, { signal } = {}) {
  const data = await graphqlRequest(FIXTURE_QUERY, { id }, { signal });
  return data.fixture;
}

/**
 * Crea una jornada.
 * @param {{stageId: string, matchdayNumber: number, label?: string, scheduledDate?: string}} input
 */
export async function createFixture(input) {
  const data = await graphqlRequest(FIXTURE_CREATE, { input: normalizeDates(input, ["scheduledDate"]) }, { auth: true });
  return data.fixtureCreate;
}

/** Actualiza una jornada (UpdateFixtureInput lleva el id dentro). */
export async function updateFixture(id, input) {
  const data = await graphqlRequest(
    FIXTURE_UPDATE,
    { input: normalizeDates({ id, ...input }, ["scheduledDate"]) },
    { auth: true },
  );
  return data.fixtureUpdate;
}

/** Elimina una jornada. Devuelve Boolean. */
export async function deleteFixture(id) {
  const data = await graphqlRequest(FIXTURE_DELETE, { id }, { auth: true });
  return data.fixtureDelete;
}

/* ─────────────── Partidos ─────────────── */

const MATCHES_QUERY = `
  query Matches(
    $page: Int
    $limit: Int
    $teamId: ID
    $competitionId: ID
    $stageId: ID
    $fixtureId: ID
    $status: String
    $dateFrom: DateTime
    $dateTo: DateTime
  ) {
    matches(
      page: $page
      limit: $limit
      teamId: $teamId
      competitionId: $competitionId
      stageId: $stageId
      fixtureId: $fixtureId
      status: $status
      dateFrom: $dateFrom
      dateTo: $dateTo
    ) {
      items { ${MATCH_FIELDS} }
      meta { ${META_FIELDS} }
    }
  }
`;

const MATCH_QUERY = `
  query Match($id: ID!) {
    match(id: $id) { ${MATCH_FIELDS} }
  }
`;

const MATCH_CREATE = `
  mutation MatchCreate($input: CreateMatchInput!) {
    matchCreate(input: $input) { ${MATCH_FIELDS} }
  }
`;

const MATCH_UPDATE = `
  mutation MatchUpdate($input: UpdateMatchInput!) {
    matchUpdate(input: $input) { ${MATCH_FIELDS} }
  }
`;

const MATCH_DELETE = `
  mutation MatchDelete($id: ID!) {
    matchDelete(id: $id)
  }
`;

/** Lista paginada de partidos. Devuelve { items, meta }. */
export async function fetchMatches({ page = 1, limit = 20, signal, ...filters } = {}) {
  const data = await graphqlRequest(MATCHES_QUERY, { page, limit, ...definedOnly(filters, MATCH_FILTERS) }, { signal });
  return data.matches;
}

/** Filtros que acepta `matches` en el servidor (todos opcionales). */
export const MATCH_FILTERS = ["teamId", "competitionId", "stageId", "fixtureId", "status", "dateFrom", "dateTo"];

/** Copia solo las claves permitidas con valor (sin undefined/null/""). */
function definedOnly(obj, allowed) {
  const out = {};
  for (const k of allowed) if (obj[k] !== undefined && obj[k] !== null && obj[k] !== "") out[k] = obj[k];
  return out;
}

/** Un partido por id (null si no existe). */
export async function fetchMatch(id, { signal } = {}) {
  const data = await graphqlRequest(MATCH_QUERY, { id }, { signal });
  return data.match;
}

/**
 * Crea un partido.
 * @param {{fixtureId: string, homeTeamId: string, awayTeamId: string, stadiumId?: string, refereeId?: string, kickOff?: string, homeScore?: number, awayScore?: number, status?: string, attendance?: number}} input
 * `fixtureId`, `homeTeamId` y `awayTeamId` obligatorios; `status` ∈ MATCH_STATUSES.
 */
export async function createMatch(input) {
  const data = await graphqlRequest(MATCH_CREATE, { input: normalizeDates(input, ["kickOff"]) }, { auth: true });
  return data.matchCreate;
}

/** Actualiza un partido (marcador, estado, sede…). UpdateMatchInput lleva el id dentro. */
export async function updateMatch(id, input) {
  const data = await graphqlRequest(
    MATCH_UPDATE,
    { input: normalizeDates({ id, ...input }, ["kickOff"]) },
    { auth: true },
  );
  return data.matchUpdate;
}

/** Elimina un partido. Devuelve Boolean. */
export async function deleteMatch(id) {
  const data = await graphqlRequest(MATCH_DELETE, { id }, { auth: true });
  return data.matchDelete;
}

/* ─────────────── Eventos de partido ─────────────── */

const MATCH_EVENTS_QUERY = `
  query MatchEvents($page: Int, $limit: Int, $matchId: ID) {
    matchEvents(page: $page, limit: $limit, matchId: $matchId) {
      items { ${MATCH_EVENT_FIELDS} }
      meta { ${META_FIELDS} }
    }
  }
`;

const MATCH_EVENT_QUERY = `
  query MatchEvent($id: ID!) {
    matchEvent(id: $id) { ${MATCH_EVENT_FIELDS} }
  }
`;

/** Un evento de partido por id (null si no existe). */
export async function fetchMatchEvent(id, { signal } = {}) {
  const data = await graphqlRequest(MATCH_EVENT_QUERY, { id }, { signal });
  return data.matchEvent;
}

const MATCH_EVENT_CREATE = `
  mutation MatchEventCreate($input: CreateMatchEventInput!) {
    matchEventCreate(input: $input) { ${MATCH_EVENT_FIELDS} }
  }
`;

/**
 * Lista paginada de eventos (goles, tarjetas, cambios). `matchEvents` no admite
 * filtro por partido: filtrar en cliente por `matchId`.
 */
/**
 * Eventos de partido. `matchId` filtra en el servidor, pero en dev (nov. 2026)
 * responde BAD_REQUEST: no usarlo en vistas públicas hasta que el backend lo arregle.
 */
export async function fetchMatchEvents({ page = 1, limit = 20, matchId, signal } = {}) {
  const data = await graphqlRequest(MATCH_EVENTS_QUERY, { page, limit, ...definedOnly({ matchId }, ["matchId"]) }, { signal });
  return data.matchEvents;
}

/**
 * Registra un evento de partido.
 * @param {{matchId: string, teamId: string, eventType: string, minute: number, addedTime?: number, playerId?: string, secondaryPlayerId?: string, notes?: string}} input
 * `eventType` ∈ MATCH_EVENT_TYPES; en SUBSTITUTION `secondaryPlayerId` es el que entra.
 */
export async function createMatchEvent(input) {
  const data = await graphqlRequest(MATCH_EVENT_CREATE, { input }, { auth: true });
  return data.matchEventCreate;
}

const MATCH_EVENT_UPDATE = `
  mutation MatchEventUpdate($input: UpdateMatchEventInput!) {
    matchEventUpdate(input: $input) { ${MATCH_EVENT_FIELDS} }
  }
`;

const MATCH_EVENT_DELETE = `
  mutation MatchEventDelete($id: ID!) {
    matchEventDelete(id: $id)
  }
`;

/** Actualiza un evento (el id va dentro de input, como en el resto de *Update). */
export async function updateMatchEvent(id, input) {
  const data = await graphqlRequest(MATCH_EVENT_UPDATE, { input: { id, ...input } }, { auth: true });
  return data.matchEventUpdate;
}

/** Elimina un evento. Devuelve Boolean. */
export async function deleteMatchEvent(id) {
  const data = await graphqlRequest(MATCH_EVENT_DELETE, { id }, { auth: true });
  return data.matchEventDelete;
}

/* ─────────────── Alineaciones ─────────────── */

/** MatchLineupType.role */
export const LINEUP_ROLES = ["STARTER", "SUBSTITUTE"];

const LINEUP_FIELDS = `
  id
  matchId
  teamId
  playerId
  playerName
  role
  shirtNumber
  isCaptain
  isGoalkeeper
`;

const MATCH_LINEUPS_QUERY = `
  query MatchLineups($matchId: ID!) {
    matchLineups(matchId: $matchId) { ${LINEUP_FIELDS} }
  }
`;

const MATCH_LINEUP_CREATE = `
  mutation MatchLineupCreate($input: CreateMatchLineupInput!) {
    matchLineupCreate(input: $input) { ${LINEUP_FIELDS} }
  }
`;

const MATCH_LINEUP_UPDATE = `
  mutation MatchLineupUpdate($input: UpdateMatchLineupInput!) {
    matchLineupUpdate(input: $input) { ${LINEUP_FIELDS} }
  }
`;

const MATCH_LINEUP_DELETE = `
  mutation MatchLineupDelete($id: ID!) {
    matchLineupDelete(id: $id)
  }
`;

/** Alineaciones de un partido (titulares STARTER y suplentes SUBSTITUTE de ambos equipos). */
export async function fetchMatchLineups(matchId, { signal } = {}) {
  const data = await graphqlRequest(MATCH_LINEUPS_QUERY, { matchId }, { signal });
  return data.matchLineups;
}

/**
 * Añade un jugador a la alineación de un partido.
 * @param {{matchId: string, teamId: string, playerId?: string, playerName?: string, role?: string, shirtNumber?: number, isCaptain?: boolean, isGoalkeeper?: boolean}} input
 * `playerId` para jugadores registrados; `playerName` para los que no tienen ficha.
 */
export async function createMatchLineup(input) {
  const data = await graphqlRequest(MATCH_LINEUP_CREATE, { input }, { auth: true });
  return data.matchLineupCreate;
}

/** Actualiza una fila de alineación (el id va dentro de input). */
export async function updateMatchLineup(id, input) {
  const data = await graphqlRequest(MATCH_LINEUP_UPDATE, { input: { id, ...input } }, { auth: true });
  return data.matchLineupUpdate;
}

/** Quita una fila de alineación. Devuelve Boolean. */
export async function deleteMatchLineup(id) {
  const data = await graphqlRequest(MATCH_LINEUP_DELETE, { id }, { auth: true });
  return data.matchLineupDelete;
}

/* ─────────────── Estadísticas de partido ─────────────── */

const TEAM_MATCH_STATS_QUERY = `
  query TeamMatchStatistics($matchId: ID!) {
    teamMatchStatistics(matchId: $matchId) { ${TEAM_STAT_FIELDS} }
  }
`;

const PLAYER_MATCH_STATS_QUERY = `
  query PlayerMatchStatistics($matchId: ID!) {
    playerMatchStatistics(matchId: $matchId) { ${PLAYER_STAT_FIELDS} }
  }
`;

const TEAM_MATCH_STAT_UPSERT = `
  mutation TeamMatchStatisticUpsert($input: UpsertTeamMatchStatisticInput!) {
    teamMatchStatisticUpsert(input: $input) { ${TEAM_STAT_FIELDS} }
  }
`;

const PLAYER_MATCH_STAT_UPSERT = `
  mutation PlayerMatchStatisticUpsert($input: UpsertPlayerMatchStatisticInput!) {
    playerMatchStatisticUpsert(input: $input) { ${PLAYER_STAT_FIELDS} }
  }
`;

/** Estadísticas por equipo de un partido (posesión, tiros, córners…). */
export async function fetchTeamMatchStatistics(matchId, { signal } = {}) {
  const data = await graphqlRequest(TEAM_MATCH_STATS_QUERY, { matchId }, { signal });
  return data.teamMatchStatistics;
}

/** Estadísticas por jugador de un partido (minutos, goles, pases…). */
export async function fetchPlayerMatchStatistics(matchId, { signal } = {}) {
  const data = await graphqlRequest(PLAYER_MATCH_STATS_QUERY, { matchId }, { signal });
  return data.playerMatchStatistics;
}

/**
 * Crea o actualiza (por matchId + teamId) las estadísticas de un equipo en un partido.
 * @param {{matchId: string, teamId: string, possession?: number, totalShots?: number, shotsOnTarget?: number, corners?: number, fouls?: number, offsides?: number}} input
 */
export async function upsertTeamMatchStatistic(input) {
  const data = await graphqlRequest(TEAM_MATCH_STAT_UPSERT, { input }, { auth: true });
  return data.teamMatchStatisticUpsert;
}

/**
 * Crea o actualiza (por matchId + playerId) las estadísticas de un jugador en un partido.
 * @param {{matchId: string, playerId: string, teamId: string, minutesPlayed?: number, goals?: number, assists?: number}} input
 */
export async function upsertPlayerMatchStatistic(input) {
  const data = await graphqlRequest(PLAYER_MATCH_STAT_UPSERT, { input }, { auth: true });
  return data.playerMatchStatisticUpsert;
}
