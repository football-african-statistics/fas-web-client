/**
 * Acceso al dominio de entrenadores de la API GraphQL:
 * entrenadores, su historial, el catálogo de atributos tácticos y las
 * puntuaciones de atributos por entrenador.
 * Documentos GraphQL + funciones de request (sin React).
 *
 * Relaciones: Coach -> Team (currentTeamId, opcional);
 * CoachHistory -> Coach; CoachAttributeScore -> Coach + CoachTacticalAttribute.
 * Las mutations CRUD requieren Bearer token (auth: true) y rol SUPER_ADMIN.
 */
import { graphqlRequest } from "../../../lib/graphqlClient";

/* ─────────────── Fragmentos de campos ─────────────── */

/* `dateOfBirth` y `contractUntil` son DateOnly ("YYYY-MM-DD") desde el 3/10/2026;
   antes eran DateTime y fallaban con los registros sin hora. */
const COACH_FIELDS = `
  id
  firstName
  lastName
  dateOfBirth
  contractUntil
  nationality
  languages
  licenseType
  assistantName
  currentTeamId
  userId
  createdAt
`;

const COACH_HISTORY_FIELDS = `
  id
  coachId
  teamName
  countryCode
  role
  startYear
  endYear
  achievementBadge
  createdAt
`;

const TACTICAL_ATTRIBUTE_FIELDS = `
  id
  code
  displayName
  description
  isActive
  createdAt
`;

const ATTRIBUTE_SCORE_FIELDS = `
  id
  coachId
  attributeId
  scoreValue
  evaluationDate
  isCurrent
  createdAt
`;

const META_FIELDS = `total page limit totalPages hasNextPage hasPreviousPage`;

/* ─────────────── Entrenadores ─────────────── */

const COACHES_QUERY = `
  query Coaches($page: Int, $limit: Int) {
    coaches(page: $page, limit: $limit) {
      items { ${COACH_FIELDS} }
      meta { ${META_FIELDS} }
    }
  }
`;

const COACH_QUERY = `
  query Coach($id: ID!) {
    coach(id: $id) { ${COACH_FIELDS} }
  }
`;

const COACH_CREATE = `
  mutation CoachCreate($input: CreateCoachInput!) {
    coachCreate(input: $input) { ${COACH_FIELDS} }
  }
`;

const COACH_UPDATE = `
  mutation CoachUpdate($input: UpdateCoachInput!) {
    coachUpdate(input: $input) { ${COACH_FIELDS} }
  }
`;

const COACH_DELETE = `
  mutation CoachDelete($id: ID!) {
    coachDelete(id: $id)
  }
`;

/** Lista paginada de entrenadores. Devuelve { items, meta }. */
export async function fetchCoaches({ page = 1, limit = 20, signal } = {}) {
  const data = await graphqlRequest(COACHES_QUERY, { page, limit }, { signal });
  return data.coaches;
}

/** Un entrenador por id. */
export async function fetchCoach(id, { signal } = {}) {
  const data = await graphqlRequest(COACH_QUERY, { id }, { signal });
  return data.coach;
}

/**
 * Crea un entrenador.
 * @param {{firstName: string, lastName: string, dateOfBirth: string, nationality: string, languages: string[], licenseType: string, currentTeamId?: string, contractUntil?: string, assistantName?: string}} input
 * `languages` es una lista de strings (obligatoria); `dateOfBirth`/`contractUntil` en ISO.
 */
export async function createCoach(input) {
  const data = await graphqlRequest(COACH_CREATE, { input }, { auth: true });
  return data.coachCreate;
}

/** Actualiza un entrenador (el id va dentro de input, como exige UpdateCoachInput). */
export async function updateCoach(id, input) {
  const data = await graphqlRequest(
    COACH_UPDATE,
    { input: { id, ...input } },
    { auth: true },
  );
  return data.coachUpdate;
}

/** Elimina un entrenador. Devuelve Boolean. */
export async function deleteCoach(id) {
  const data = await graphqlRequest(COACH_DELETE, { id }, { auth: true });
  return data.coachDelete;
}

/* ─────────────── Vínculo cuenta ↔ entrenador ─────────────── */

const MY_COACH_QUERY = `
  query MyCoach {
    myCoach { ${COACH_FIELDS} }
  }
`;

const COACH_LINK_USER = `
  mutation CoachLinkUser($coachId: ID!, $userId: String) {
    coachLinkUser(coachId: $coachId, userId: $userId) { ${COACH_FIELDS} }
  }
`;

/** Ficha de entrenador vinculada a la cuenta logueada (null si no hay). Requiere auth. */
export async function fetchMyCoach({ signal } = {}) {
  const data = await graphqlRequest(MY_COACH_QUERY, {}, { auth: true, signal });
  return data.myCoach;
}

/** Vincula un entrenador a una cuenta (SUPER_ADMIN). `userId` null desvincula. */
export async function linkCoachUser(coachId, userId) {
  const data = await graphqlRequest(COACH_LINK_USER, { coachId, userId: userId ?? null }, { auth: true });
  return data.coachLinkUser;
}

/* ─────────────── Historial de entrenadores ─────────────── */

const COACH_HISTORIES_QUERY = `
  query CoachHistories($page: Int, $limit: Int) {
    coachHistories(page: $page, limit: $limit) {
      items { ${COACH_HISTORY_FIELDS} }
      meta { ${META_FIELDS} }
    }
  }
`;

const COACH_HISTORY_CREATE = `
  mutation CoachHistoryCreate($input: CreateCoachHistoryInput!) {
    coachHistoryCreate(input: $input) { ${COACH_HISTORY_FIELDS} }
  }
`;

const COACH_HISTORY_UPDATE = `
  mutation CoachHistoryUpdate($input: UpdateCoachHistoryInput!) {
    coachHistoryUpdate(input: $input) { ${COACH_HISTORY_FIELDS} }
  }
`;

const COACH_HISTORY_DELETE = `
  mutation CoachHistoryDelete($id: ID!) {
    coachHistoryDelete(id: $id)
  }
`;

/** Lista paginada de historiales de entrenador. Devuelve { items, meta }. */
const COACH_HISTORY_QUERY = `
  query CoachHistory($id: ID!) {
    coachHistory(id: $id) { ${COACH_HISTORY_FIELDS} }
  }
`;

/** Una entrada de historial por id (null si no existe). */
export async function fetchCoachHistory(id, { signal } = {}) {
  const data = await graphqlRequest(COACH_HISTORY_QUERY, { id }, { signal });
  return data.coachHistory;
}

export async function fetchCoachHistories({ page = 1, limit = 20, signal } = {}) {
  const data = await graphqlRequest(COACH_HISTORIES_QUERY, { page, limit }, { signal });
  return data.coachHistories;
}

/**
 * Crea una entrada de historial.
 * @param {{coachId: string, teamName: string, countryCode: string, startYear: number, role?: string, endYear?: number, achievementBadge?: string}} input
 */
export async function createCoachHistory(input) {
  const data = await graphqlRequest(COACH_HISTORY_CREATE, { input }, { auth: true });
  return data.coachHistoryCreate;
}

/** Actualiza una entrada de historial (el id va dentro de input). */
export async function updateCoachHistory(id, input) {
  const data = await graphqlRequest(
    COACH_HISTORY_UPDATE,
    { input: { id, ...input } },
    { auth: true },
  );
  return data.coachHistoryUpdate;
}

/** Elimina una entrada de historial. Devuelve Boolean. */
export async function deleteCoachHistory(id) {
  const data = await graphqlRequest(COACH_HISTORY_DELETE, { id }, { auth: true });
  return data.coachHistoryDelete;
}

/* ─────────────── Atributos tácticos (catálogo) ─────────────── */

const TACTICAL_ATTRIBUTES_QUERY = `
  query CoachTacticalAttributes($page: Int, $limit: Int) {
    coachTacticalAttributes(page: $page, limit: $limit) {
      items { ${TACTICAL_ATTRIBUTE_FIELDS} }
      meta { ${META_FIELDS} }
    }
  }
`;

const TACTICAL_ATTRIBUTE_CREATE = `
  mutation CoachTacticalAttributeCreate($input: CreateCoachTacticalAttributeInput!) {
    coachTacticalAttributeCreate(input: $input) { ${TACTICAL_ATTRIBUTE_FIELDS} }
  }
`;

const TACTICAL_ATTRIBUTE_UPDATE = `
  mutation CoachTacticalAttributeUpdate($input: UpdateCoachTacticalAttributeInput!) {
    coachTacticalAttributeUpdate(input: $input) { ${TACTICAL_ATTRIBUTE_FIELDS} }
  }
`;

const TACTICAL_ATTRIBUTE_DELETE = `
  mutation CoachTacticalAttributeDelete($id: ID!) {
    coachTacticalAttributeDelete(id: $id)
  }
`;

/** Lista paginada del catálogo de atributos tácticos. Devuelve { items, meta }. */
const TACTICAL_ATTRIBUTE_QUERY = `
  query CoachTacticalAttribute($id: ID!) {
    coachTacticalAttribute(id: $id) { ${TACTICAL_ATTRIBUTE_FIELDS} }
  }
`;

/** Un atributo táctico por id (null si no existe). */
export async function fetchTacticalAttribute(id, { signal } = {}) {
  const data = await graphqlRequest(TACTICAL_ATTRIBUTE_QUERY, { id }, { signal });
  return data.coachTacticalAttribute;
}

export async function fetchTacticalAttributes({ page = 1, limit = 20, signal } = {}) {
  const data = await graphqlRequest(TACTICAL_ATTRIBUTES_QUERY, { page, limit }, { signal });
  return data.coachTacticalAttributes;
}

/**
 * Crea un atributo táctico.
 * @param {{code: string, displayName: string, description?: string}} input
 */
export async function createTacticalAttribute(input) {
  const data = await graphqlRequest(TACTICAL_ATTRIBUTE_CREATE, { input }, { auth: true });
  return data.coachTacticalAttributeCreate;
}

/** Actualiza un atributo táctico (el id va dentro de input; admite `isActive`). */
export async function updateTacticalAttribute(id, input) {
  const data = await graphqlRequest(
    TACTICAL_ATTRIBUTE_UPDATE,
    { input: { id, ...input } },
    { auth: true },
  );
  return data.coachTacticalAttributeUpdate;
}

/** Elimina un atributo táctico. Devuelve Boolean. */
export async function deleteTacticalAttribute(id) {
  const data = await graphqlRequest(TACTICAL_ATTRIBUTE_DELETE, { id }, { auth: true });
  return data.coachTacticalAttributeDelete;
}

/* ─────────────── Puntuaciones de atributos ─────────────── */

const ATTRIBUTE_SCORES_QUERY = `
  query CoachAttributeScores($page: Int, $limit: Int) {
    coachAttributeScores(page: $page, limit: $limit) {
      items { ${ATTRIBUTE_SCORE_FIELDS} }
      meta { ${META_FIELDS} }
    }
  }
`;

const ATTRIBUTE_SCORE_CREATE = `
  mutation CoachAttributeScoreCreate($input: CreateCoachAttributeScoreInput!) {
    coachAttributeScoreCreate(input: $input) { ${ATTRIBUTE_SCORE_FIELDS} }
  }
`;

const ATTRIBUTE_SCORE_UPDATE = `
  mutation CoachAttributeScoreUpdate($input: UpdateCoachAttributeScoreInput!) {
    coachAttributeScoreUpdate(input: $input) { ${ATTRIBUTE_SCORE_FIELDS} }
  }
`;

const ATTRIBUTE_SCORE_DELETE = `
  mutation CoachAttributeScoreDelete($id: ID!) {
    coachAttributeScoreDelete(id: $id)
  }
`;

/** Lista paginada de puntuaciones de atributos. Devuelve { items, meta }. */
const ATTRIBUTE_SCORE_QUERY = `
  query CoachAttributeScore($id: ID!) {
    coachAttributeScore(id: $id) { ${ATTRIBUTE_SCORE_FIELDS} }
  }
`;

/** Una puntuación de atributo por id (null si no existe). */
export async function fetchAttributeScore(id, { signal } = {}) {
  const data = await graphqlRequest(ATTRIBUTE_SCORE_QUERY, { id }, { signal });
  return data.coachAttributeScore;
}

export async function fetchAttributeScores({ page = 1, limit = 20, signal } = {}) {
  const data = await graphqlRequest(ATTRIBUTE_SCORES_QUERY, { page, limit }, { signal });
  return data.coachAttributeScores;
}

/**
 * Crea una puntuación de atributo.
 * @param {{coachId: string, attributeId: string, scoreValue: number, evaluationDate?: string}} input
 */
export async function createAttributeScore(input) {
  const data = await graphqlRequest(ATTRIBUTE_SCORE_CREATE, { input }, { auth: true });
  return data.coachAttributeScoreCreate;
}

/**
 * Actualiza una puntuación de atributo. UpdateCoachAttributeScoreInput solo
 * admite `scoreValue` e `isCurrent` (el id va dentro de input).
 * @param {{scoreValue?: number, isCurrent?: boolean}} input
 */
export async function updateAttributeScore(id, input) {
  const data = await graphqlRequest(
    ATTRIBUTE_SCORE_UPDATE,
    { input: { id, ...input } },
    { auth: true },
  );
  return data.coachAttributeScoreUpdate;
}

/** Elimina una puntuación de atributo. Devuelve Boolean. */
export async function deleteAttributeScore(id) {
  const data = await graphqlRequest(ATTRIBUTE_SCORE_DELETE, { id }, { auth: true });
  return data.coachAttributeScoreDelete;
}
