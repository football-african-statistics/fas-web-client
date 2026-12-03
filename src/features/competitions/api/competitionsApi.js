/**
 * Acceso a temporadas, competiciones y fases (stages) de la API GraphQL.
 * Documentos GraphQL + funciones de request (sin React).
 *
 * Relaciones: Competition -> Season (+ Federation / país opcional);
 * Stage -> Competition. Las mutations CRUD requieren Bearer token (auth: true)
 * y rol SUPER_ADMIN. Los *Update reciben solo `input` (el id va dentro).
 */
import { graphqlRequest } from "../../../lib/graphqlClient";
import { normalizeDates } from "../../../lib/dateTime";

/* ─────────────── Fragmentos de campos ─────────────── */

const SEASON_FIELDS = `
  id
  code
  name
  startDate
  endDate
  isActive
  createdAt
`;

const COMPETITION_FIELDS = `
  id
  seasonId
  name
  code
  competitionType
  divisionLevel
  countryCode
  federationId
  gender
  isActive
  logoUrl
  createdAt
`;

const STAGE_FIELDS = `
  id
  competitionId
  name
  stageType
  sortOrder
  promotionSpots
  relegationSpots
  isActive
  createdAt
`;

const META_FIELDS = `total page limit totalPages hasNextPage hasPreviousPage`;

/** Normaliza startDate/endDate de la temporada al scalar DateTime. */
const normalizeSeasonInput = (input) => normalizeDates(input, ["startDate", "endDate"]);

/* ─────────────── Temporadas ─────────────── */

const SEASONS_QUERY = `
  query Seasons($page: Int, $limit: Int) {
    seasons(page: $page, limit: $limit) {
      items { ${SEASON_FIELDS} }
      meta { ${META_FIELDS} }
    }
  }
`;

const SEASON_QUERY = `
  query Season($id: ID!) {
    season(id: $id) { ${SEASON_FIELDS} }
  }
`;

const SEASON_CREATE = `
  mutation SeasonCreate($input: CreateSeasonInput!) {
    seasonCreate(input: $input) { ${SEASON_FIELDS} }
  }
`;

const SEASON_UPDATE = `
  mutation SeasonUpdate($input: UpdateSeasonInput!) {
    seasonUpdate(input: $input) { ${SEASON_FIELDS} }
  }
`;

const SEASON_DELETE = `
  mutation SeasonDelete($id: ID!) {
    seasonDelete(id: $id)
  }
`;

/** Lista paginada de temporadas. Devuelve { items, meta }. */
export async function fetchSeasons({ page = 1, limit = 20, signal } = {}) {
  const data = await graphqlRequest(SEASONS_QUERY, { page, limit }, { signal });
  return data.seasons;
}

/** Una temporada por id. */
export async function fetchSeason(id, { signal } = {}) {
  const data = await graphqlRequest(SEASON_QUERY, { id }, { signal });
  return data.season;
}

/**
 * Crea una temporada.
 * @param {{code: string, name: string, startDate: string, endDate: string, isActive?: boolean}} input
 * `code`, `name`, `startDate` y `endDate` obligatorios (fechas "YYYY-MM-DD" o ISO).
 */
export async function createSeason(input) {
  const data = await graphqlRequest(SEASON_CREATE, { input: normalizeSeasonInput(input) }, { auth: true });
  return data.seasonCreate;
}

/**
 * Actualiza una temporada (campos opcionales; UpdateSeasonInput lleva el id dentro).
 * @param {{code?: string, name?: string, startDate?: string, endDate?: string, isActive?: boolean}} input
 */
export async function updateSeason(id, input) {
  const data = await graphqlRequest(
    SEASON_UPDATE,
    { input: normalizeSeasonInput({ id, ...input }) },
    { auth: true },
  );
  return data.seasonUpdate;
}

/** Elimina una temporada. Devuelve Boolean. */
export async function deleteSeason(id) {
  const data = await graphqlRequest(SEASON_DELETE, { id }, { auth: true });
  return data.seasonDelete;
}

/* ─────────────── Competiciones ─────────────── */

const COMPETITIONS_QUERY = `
  query Competitions(
    $page: Int
    $limit: Int
    $name: String
    $divisionLevel: Int
    $international: Boolean
    $countryCode: String
  ) {
    competitions(
      page: $page
      limit: $limit
      name: $name
      divisionLevel: $divisionLevel
      international: $international
      countryCode: $countryCode
    ) {
      items { ${COMPETITION_FIELDS} }
      meta { ${META_FIELDS} }
    }
  }
`;

const COMPETITION_QUERY = `
  query Competition($id: ID!) {
    competition(id: $id) { ${COMPETITION_FIELDS} }
  }
`;

const COMPETITION_CREATE = `
  mutation CompetitionCreate($input: CreateCompetitionInput!) {
    competitionCreate(input: $input) { ${COMPETITION_FIELDS} }
  }
`;

const COMPETITION_UPDATE = `
  mutation CompetitionUpdate($input: UpdateCompetitionInput!) {
    competitionUpdate(input: $input) { ${COMPETITION_FIELDS} }
  }
`;

const COMPETITION_DELETE = `
  mutation CompetitionDelete($id: ID!) {
    competitionDelete(id: $id)
  }
`;

/**
 * Lista paginada de competiciones. Devuelve { items, meta }.
 * Filtros opcionales (se omiten si no vienen): `name`, `divisionLevel`
 * (1 = primera división), `international` (true = sin país, false = nacional)
 * y `countryCode` (ISO del país).
 */
export async function fetchCompetitions({
  page = 1,
  limit = 20,
  name,
  divisionLevel,
  international,
  countryCode,
  signal,
} = {}) {
  const filters = Object.fromEntries(
    Object.entries({ name, divisionLevel, international, countryCode }).filter(
      ([, v]) => v !== undefined && v !== null && v !== "",
    ),
  );
  const data = await graphqlRequest(COMPETITIONS_QUERY, { page, limit, ...filters }, { signal });
  return data.competitions;
}

/** Una competición por id. */
export async function fetchCompetition(id, { signal } = {}) {
  const data = await graphqlRequest(COMPETITION_QUERY, { id }, { signal });
  return data.competition;
}

/**
 * Crea una competición.
 * @param {{seasonId: string, name: string, code: string, competitionType: string, divisionLevel?: number, countryCode?: string, federationId?: string, gender?: string, isActive?: boolean, logoUrl?: string}} input
 * `seasonId`, `name`, `code` y `competitionType` (LEAGUE | CUP | HYBRID) obligatorios.
 * Sin `countryCode` la competición es internacional.
 */
export async function createCompetition(input) {
  const data = await graphqlRequest(COMPETITION_CREATE, { input }, { auth: true });
  return data.competitionCreate;
}

/**
 * Actualiza una competición (campos opcionales; UpdateCompetitionInput lleva el id dentro).
 * @param {object} input
 */
export async function updateCompetition(id, input) {
  const data = await graphqlRequest(COMPETITION_UPDATE, { input: { id, ...input } }, { auth: true });
  return data.competitionUpdate;
}

/** Elimina una competición. Devuelve Boolean. */
export async function deleteCompetition(id) {
  const data = await graphqlRequest(COMPETITION_DELETE, { id }, { auth: true });
  return data.competitionDelete;
}

/* ─────────────── Fases (stages) ─────────────── */

const STAGES_QUERY = `
  query Stages($page: Int, $limit: Int) {
    stages(page: $page, limit: $limit) {
      items { ${STAGE_FIELDS} }
      meta { ${META_FIELDS} }
    }
  }
`;

const STAGE_QUERY = `
  query Stage($id: ID!) {
    stage(id: $id) { ${STAGE_FIELDS} }
  }
`;

const STAGE_CREATE = `
  mutation StageCreate($input: CreateStageInput!) {
    stageCreate(input: $input) { ${STAGE_FIELDS} }
  }
`;

const STAGE_UPDATE = `
  mutation StageUpdate($input: UpdateStageInput!) {
    stageUpdate(input: $input) { ${STAGE_FIELDS} }
  }
`;

const STAGE_DELETE = `
  mutation StageDelete($id: ID!) {
    stageDelete(id: $id)
  }
`;

/** Lista paginada de fases. Devuelve { items, meta }. */
export async function fetchStages({ page = 1, limit = 20, signal } = {}) {
  const data = await graphqlRequest(STAGES_QUERY, { page, limit }, { signal });
  return data.stages;
}

/** Una fase por id. */
export async function fetchStage(id, { signal } = {}) {
  const data = await graphqlRequest(STAGE_QUERY, { id }, { signal });
  return data.stage;
}

/**
 * Crea una fase de competición.
 * @param {{competitionId: string, name: string, stageType: string, sortOrder?: number, promotionSpots?: number, relegationSpots?: number, isActive?: boolean}} input
 * `competitionId`, `name` y `stageType` (ROUND_ROBIN | KNOCKOUT | GROUP) obligatorios.
 */
export async function createStage(input) {
  const data = await graphqlRequest(STAGE_CREATE, { input }, { auth: true });
  return data.stageCreate;
}

/**
 * Actualiza una fase (campos opcionales; UpdateStageInput lleva el id dentro).
 * @param {object} input
 */
export async function updateStage(id, input) {
  const data = await graphqlRequest(STAGE_UPDATE, { input: { id, ...input } }, { auth: true });
  return data.stageUpdate;
}

/** Elimina una fase. Devuelve Boolean. */
export async function deleteStage(id) {
  const data = await graphqlRequest(STAGE_DELETE, { id }, { auth: true });
  return data.stageDelete;
}

/* ─────────────── Read models por fase (públicos) ─────────────── */

const STANDINGS_QUERY = `
  query Standings($stageId: ID!) {
    standings(stageId: $stageId) {
      id
      stageId
      teamId
      played
      won
      drawn
      lost
      goalsFor
      goalsAgainst
      goalDifference
      points
      position
      group
      updatedAt
      team { id name logoUrl isNationalTeam }
    }
  }
`;

const TOP_SCORERS_QUERY = `
  query TopScorers($stageId: ID!, $limit: Int) {
    topScorers(stageId: $stageId, limit: $limit) {
      position
      playerId
      teamId
      goals
      player { id firstName lastName nationality teamId }
      team { id name logoUrl isNationalTeam }
    }
  }
`;

const TOP_MINUTES_QUERY = `
  query TopMinutesPlayers($stageId: ID!, $limit: Int) {
    topMinutesPlayers(stageId: $stageId, limit: $limit) {
      position
      playerId
      teamId
      minutes
      appearances
      player { id firstName lastName nationality teamId }
      team { id name logoUrl isNationalTeam }
    }
  }
`;

const CUP_BRACKET_QUERY = `
  query CupBracket($stageId: ID!) {
    cupBracket(stageId: $stageId) {
      id
      stageId
      round
      roundName
      orderInRound
      legs
      homeTeamId
      awayTeamId
      winnerTeamId
      nextTieId
      nextSlot
      homeTeam { id name logoUrl isNationalTeam }
      awayTeam { id name logoUrl isNationalTeam }
    }
  }
`;

/**
 * Tabla de posiciones de una fase, ordenada por puntos. En fases de grupos
 * cada fila trae su `group` ("A", "B"…). Devuelve un array (sin paginar).
 */
export async function fetchStandings(stageId, { signal } = {}) {
  const data = await graphqlRequest(STANDINGS_QUERY, { stageId }, { signal });
  return data.standings;
}

/** Goleadores de una fase (desc por goles). Solo ids: resolver nombres aparte. */
export async function fetchTopScorers(stageId, { limit = 10, signal } = {}) {
  const data = await graphqlRequest(TOP_SCORERS_QUERY, { stageId, limit }, { signal });
  return data.topScorers;
}

/** Jugadores con más minutos en una fase (desc por minutos). */
export async function fetchTopMinutesPlayers(stageId, { limit = 10, signal } = {}) {
  const data = await graphqlRequest(TOP_MINUTES_QUERY, { stageId, limit }, { signal });
  return data.topMinutesPlayers;
}

/** Cuadro eliminatorio de una fase KNOCKOUT, ordenado por ronda y posición. */
export async function fetchCupBracket(stageId, { signal } = {}) {
  const data = await graphqlRequest(CUP_BRACKET_QUERY, { stageId }, { signal });
  return data.cupBracket;
}

const TOP_ASSISTS_QUERY = `
  query TopAssists($stageId: ID!, $limit: Int) {
    topAssists(stageId: $stageId, limit: $limit) {
      position
      playerId
      teamId
      assists
      player { id firstName lastName nationality teamId }
      team { id name logoUrl isNationalTeam }
    }
  }
`;

const TEAM_FORM_QUERY = `
  query TeamForm($stageId: ID!, $teamId: ID!, $last: Int) {
    teamForm(stageId: $stageId, teamId: $teamId, last: $last) {
      teamId
      form
      results {
        matchId
        kickOff
        opponentTeamId
        isHome
        goalsFor
        goalsAgainst
        outcome
      }
    }
  }
`;

/** Máximos asistentes de una fase (desc por asistencias). Solo ids: resolver nombres aparte. */
export async function fetchTopAssists(stageId, { limit = 10, signal } = {}) {
  const data = await graphqlRequest(TOP_ASSISTS_QUERY, { stageId, limit }, { signal });
  return data.topAssists;
}

/**
 * Racha reciente de un equipo en una fase: `form` es la cadena de resultados
 * (p. ej. "LWLWW", el más reciente primero) y `results` el detalle por partido,
 * en el mismo orden.
 */
export async function fetchTeamForm(stageId, teamId, { last = 5, signal } = {}) {
  const data = await graphqlRequest(TEAM_FORM_QUERY, { stageId, teamId, last }, { signal });
  return data.teamForm;
}

const COMPETITIONS_SEARCH_QUERY = `
  query CompetitionsSearch($query: String!, $limit: Int) {
    competitionsSearch(query: $query, limit: $limit) { ${COMPETITION_FIELDS} }
  }
`;

/** Búsqueda de competiciones por texto (nombre o código). */
export async function searchCompetitions(query, { limit = 10, signal } = {}) {
  const data = await graphqlRequest(COMPETITIONS_SEARCH_QUERY, { query, limit }, { signal });
  return data.competitionsSearch;
}

/* ─────────────── Generación de calendarios (SUPER_ADMIN) ─────────────── */

const LEAGUE_SCHEDULE_GENERATE = `
  mutation LeagueScheduleGenerate($input: GenerateLeagueScheduleInput!) {
    leagueScheduleGenerate(input: $input) { stageId matchdays matchesCreated }
  }
`;

const CUP_BRACKET_GENERATE = `
  mutation CupBracketGenerate($input: GenerateCupBracketInput!) {
    cupBracketGenerate(input: $input) { stageId rounds tiesCreated firstRoundMatches }
  }
`;

const HYBRID_GROUPS_GENERATE = `
  mutation HybridGroupsGenerate($input: GenerateHybridGroupsInput!) {
    hybridGroupsGenerate(input: $input) { competitionId groupsCreated }
  }
`;

const HYBRID_KNOCKOUT_GENERATE = `
  mutation HybridKnockoutGenerate($competitionId: ID!) {
    hybridKnockoutGenerate(competitionId: $competitionId) { competitionId knockoutStageId }
  }
`;

/**
 * Genera el calendario todos-contra-todos de una fase de liga (jornadas + partidos).
 * @param {{stageId: string, teamIds: string[]}} input
 */
export async function generateLeagueSchedule(input) {
  const data = await graphqlRequest(LEAGUE_SCHEDULE_GENERATE, { input }, { auth: true });
  return data.leagueScheduleGenerate;
}

/**
 * Genera el cuadro eliminatorio de una fase KNOCKOUT.
 * @param {{stageId: string, teamIds: string[], legs?: number}} input `legs` 1 (partido único) o 2 (ida y vuelta).
 */
export async function generateCupBracket(input) {
  const data = await graphqlRequest(CUP_BRACKET_GENERATE, { input }, { auth: true });
  return data.cupBracketGenerate;
}

/**
 * Genera la fase de grupos de una competición HYBRID (una fase por grupo).
 * @param {{competitionId: string, groups: {name: string, teamIds: string[], qualifiers?: number}[]}} input
 */
export async function generateHybridGroups(input) {
  const data = await graphqlRequest(HYBRID_GROUPS_GENERATE, { input }, { auth: true });
  return data.hybridGroupsGenerate;
}

/** Genera la fase eliminatoria de una competición HYBRID con los clasificados de los grupos. */
export async function generateHybridKnockout(competitionId) {
  const data = await graphqlRequest(HYBRID_KNOCKOUT_GENERATE, { competitionId }, { auth: true });
  return data.hybridKnockoutGenerate;
}

const STATS_RECALCULATE = `
  mutation CompetitionStatsRecalculate($competitionId: ID!) {
    competitionStatsRecalculate(competitionId: $competitionId) {
      jobId
      status
      competitionId
    }
  }
`;

/**
 * Encola un recálculo asíncrono de estadísticas (tabla de posiciones + stats
 * individuales por partido) de toda una competición (FP-55). Devuelve el job
 * encolado; el resultado llega por el canal realtime de standings. SUPER_ADMIN.
 * @param {string} competitionId
 */
export async function recalculateCompetitionStats(competitionId) {
  const data = await graphqlRequest(STATS_RECALCULATE, { competitionId }, { auth: true });
  return data.competitionStatsRecalculate;
}
