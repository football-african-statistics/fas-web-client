/**
 * Acceso a árbitros, designaciones arbitrales (terna por partido), evaluaciones
 * e historial de partidos de la API GraphQL.
 * Documentos GraphQL + funciones de request (sin React).
 *
 * Relación: Referee -> Federation.
 * Las mutations CRUD requieren Bearer token (auth: true) y rol SUPER_ADMIN.
 * `refereeUpdate` recibe SOLO `input` (con el id dentro), igual que el resto de
 * mutations *Update del schema.
 */
import { graphqlRequest } from "../../../lib/graphqlClient";

const REFEREE_FIELDS = `
  id
  federationId
  userId
  firstName
  lastName
  dateOfBirth
  badgeType
  isActive
  nationality
  city
  isFifaBadge
  refereeDivision
  createdAt
`;

const META_FIELDS = `total page limit totalPages hasNextPage hasPreviousPage`;

const REFEREES_QUERY = `
  query Referees($page: Int, $limit: Int) {
    referees(page: $page, limit: $limit) {
      items { ${REFEREE_FIELDS} }
      meta { ${META_FIELDS} }
    }
  }
`;

const REFEREE_QUERY = `
  query Referee($id: ID!) {
    referee(id: $id) { ${REFEREE_FIELDS} }
  }
`;

const REFEREE_CREATE = `
  mutation RefereeCreate($input: CreateRefereeInput!) {
    refereeCreate(input: $input) { ${REFEREE_FIELDS} }
  }
`;

const REFEREE_UPDATE = `
  mutation RefereeUpdate($input: UpdateRefereeInput!) {
    refereeUpdate(input: $input) { ${REFEREE_FIELDS} }
  }
`;

const REFEREE_DELETE = `
  mutation RefereeDelete($id: ID!) {
    refereeDelete(id: $id)
  }
`;

/** Lista paginada de árbitros. Devuelve { items, meta }. */
export async function fetchReferees({ page = 1, limit = 20, signal } = {}) {
  const data = await graphqlRequest(REFEREES_QUERY, { page, limit }, { signal });
  return data.referees;
}

/** Un árbitro por id. */
export async function fetchReferee(id, { signal } = {}) {
  const data = await graphqlRequest(REFEREE_QUERY, { id }, { signal });
  return data.referee;
}

/**
 * Crea un árbitro.
 * @param {{federationId: string, firstName: string, lastName: string, dateOfBirth: string, badgeType: string, nationality: string, city: string, isFifaBadge?: boolean, refereeDivision?: number}} input
 * Los 7 primeros son obligatorios (`dateOfBirth` en ISO).
 */
export async function createReferee(input) {
  const data = await graphqlRequest(REFEREE_CREATE, { input }, { auth: true });
  return data.refereeCreate;
}

/**
 * Actualiza un árbitro. `refereeUpdate` recibe SOLO `input` (con el id dentro),
 * como exige UpdateRefereeInput; admite además `isActive`.
 * @param {object} input
 */
export async function updateReferee(id, input) {
  const data = await graphqlRequest(
    REFEREE_UPDATE,
    { input: { id, ...input } },
    { auth: true },
  );
  return data.refereeUpdate;
}

/** Elimina un árbitro. Devuelve Boolean. */
export async function deleteReferee(id) {
  const data = await graphqlRequest(REFEREE_DELETE, { id }, { auth: true });
  return data.refereeDelete;
}

/* ─────────────── Vínculo cuenta ↔ árbitro ─────────────── */

const MY_REFEREE_QUERY = `
  query MyReferee {
    myReferee { ${REFEREE_FIELDS} }
  }
`;

const REFEREE_LINK_USER = `
  mutation RefereeLinkUser($refereeId: ID!, $userId: String) {
    refereeLinkUser(refereeId: $refereeId, userId: $userId) { ${REFEREE_FIELDS} }
  }
`;

/** Ficha de árbitro vinculada a la cuenta logueada (null si no hay). Requiere auth. */
export async function fetchMyReferee({ signal } = {}) {
  const data = await graphqlRequest(MY_REFEREE_QUERY, {}, { auth: true, signal });
  return data.myReferee;
}

/** Vincula un árbitro a una cuenta (SUPER_ADMIN). `userId` null desvincula. */
export async function linkRefereeUser(refereeId, userId) {
  const data = await graphqlRequest(REFEREE_LINK_USER, { refereeId, userId: userId ?? null }, { auth: true });
  return data.refereeLinkUser;
}

/* ─────────────── Designaciones (terna por partido) ─────────────── */

/** MatchRefereeAssignmentType.role */
export const REFEREE_ROLES = ["MAIN", "ASSISTANT_1", "ASSISTANT_2", "FOURTH_OFFICIAL", "VAR", "AVAR"];

const ASSIGNMENT_FIELDS = `
  id
  matchId
  refereeId
  refereeName
  role
  status
  createdAt
  updatedAt
`;

const MATCH_REFEREE_CREW_QUERY = `
  query MatchRefereeCrew($matchId: ID!) {
    matchRefereeCrew(matchId: $matchId) { ${ASSIGNMENT_FIELDS} }
  }
`;

const REFEREE_ASSIGN = `
  mutation RefereeAssign($input: AssignRefereeInput!) {
    refereeAssign(input: $input) { ${ASSIGNMENT_FIELDS} }
  }
`;

const REFEREE_ASSIGNMENT_REMOVE = `
  mutation RefereeAssignmentRemove($id: ID!) {
    refereeAssignmentRemove(id: $id)
  }
`;

const REFEREE_CREW_PUBLISH = `
  mutation RefereeCrewPublish($matchId: ID!) {
    refereeCrewPublish(matchId: $matchId)
  }
`;

/** Terna arbitral de un partido (una fila por rol). */
export async function fetchMatchRefereeCrew(matchId, { signal } = {}) {
  const data = await graphqlRequest(MATCH_REFEREE_CREW_QUERY, { matchId }, { signal });
  return data.matchRefereeCrew;
}

/**
 * Designa un árbitro a un partido en un rol (REFEREE_ROLES).
 * @param {{matchId: string, role: string, refereeId?: string, refereeName?: string}} input
 * `refereeId` para árbitros registrados; `refereeName` para externos sin ficha.
 */
export async function assignReferee(input) {
  const data = await graphqlRequest(REFEREE_ASSIGN, { input }, { auth: true });
  return data.refereeAssign;
}

/** Quita una designación. Devuelve Boolean. */
export async function removeRefereeAssignment(id) {
  const data = await graphqlRequest(REFEREE_ASSIGNMENT_REMOVE, { id }, { auth: true });
  return data.refereeAssignmentRemove;
}

/** Publica la terna de un partido. Devuelve cuántas designaciones se publicaron. */
export async function publishRefereeCrew(matchId) {
  const data = await graphqlRequest(REFEREE_CREW_PUBLISH, { matchId }, { auth: true });
  return data.refereeCrewPublish;
}

/* ─────────────── Evaluaciones e historial ─────────────── */

const EVALUATION_FIELDS = `
  id
  refereeId
  matchId
  evaluatorId
  gameControl
  ruleApplication
  positioning
  communication
  overallScore
  physicalCondition
  conflictedDecisions
  reportNotes
  dataTier
  createdAt
`;

const REFEREE_EVALUATIONS_QUERY = `
  query RefereeEvaluations($refereeId: ID!) {
    refereeEvaluations(refereeId: $refereeId) { ${EVALUATION_FIELDS} }
  }
`;

const REFEREE_EVALUATION_SUMMARY_QUERY = `
  query RefereeEvaluationSummary($refereeId: ID!) {
    refereeEvaluationSummary(refereeId: $refereeId) {
      refereeId
      evaluationsCount
      avgGameControl
      avgRuleApplication
      avgPositioning
      avgCommunication
      avgOverall
    }
  }
`;

const REFEREE_MATCH_HISTORY_QUERY = `
  query RefereeMatchHistory($refereeId: ID!) {
    refereeMatchHistory(refereeId: $refereeId) {
      matchId
      role
      homeTeamId
      awayTeamId
      kickOff
      status
      homeScore
      awayScore
      homeTeam { id name logoUrl }
      awayTeam { id name logoUrl }
    }
  }
`;

const REFEREE_EVALUATION_CREATE = `
  mutation RefereeEvaluationCreate($input: CreateRefereeEvaluationInput!) {
    refereeEvaluationCreate(input: $input) { ${EVALUATION_FIELDS} }
  }
`;

/** Evaluaciones de un árbitro. */
export async function fetchRefereeEvaluations(refereeId, { signal } = {}) {
  const data = await graphqlRequest(REFEREE_EVALUATIONS_QUERY, { refereeId }, { signal });
  return data.refereeEvaluations;
}

/** Medias de las evaluaciones de un árbitro. */
export async function fetchRefereeEvaluationSummary(refereeId, { signal } = {}) {
  const data = await graphqlRequest(REFEREE_EVALUATION_SUMMARY_QUERY, { refereeId }, { signal });
  return data.refereeEvaluationSummary;
}

/** Partidos dirigidos por un árbitro (con su rol en cada uno). */
export async function fetchRefereeMatchHistory(refereeId, { signal } = {}) {
  const data = await graphqlRequest(REFEREE_MATCH_HISTORY_QUERY, { refereeId }, { signal });
  return data.refereeMatchHistory;
}

/**
 * Registra una evaluación de árbitro (puntuaciones 1-10).
 * @param {{refereeId: string, matchId?: string, gameControl: number, ruleApplication: number, positioning: number, communication: number, physicalCondition?: number, conflictedDecisions?: number, reportNotes?: string}} input
 */
export async function createRefereeEvaluation(input) {
  const data = await graphqlRequest(REFEREE_EVALUATION_CREATE, { input }, { auth: true });
  return data.refereeEvaluationCreate;
}

const REFEREE_EVALUATION_UPDATE = `
  mutation RefereeEvaluationUpdate($input: UpdateRefereeEvaluationInput!) {
    refereeEvaluationUpdate(input: $input) { ${EVALUATION_FIELDS} }
  }
`;

const REFEREE_EVALUATION_DELETE = `
  mutation RefereeEvaluationDelete($id: ID!) {
    refereeEvaluationDelete(id: $id)
  }
`;

/** Actualiza una evaluación (el id va dentro de input, como en el resto de *Update). */
export async function updateRefereeEvaluation(id, input) {
  const data = await graphqlRequest(REFEREE_EVALUATION_UPDATE, { input: { id, ...input } }, { auth: true });
  return data.refereeEvaluationUpdate;
}

/** Elimina una evaluación. Devuelve Boolean. */
export async function deleteRefereeEvaluation(id) {
  const data = await graphqlRequest(REFEREE_EVALUATION_DELETE, { id }, { auth: true });
  return data.refereeEvaluationDelete;
}
