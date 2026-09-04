/**
 * Acceso a jugadores de la API GraphQL.
 * Documentos GraphQL + funciones de request (sin React).
 *
 * Relación: Player -> Team (opcional, agente libre si no tiene teamId).
 * Las mutations CRUD requieren Bearer token (auth: true) y rol SUPER_ADMIN.
 */
import { graphqlRequest } from "../../../lib/graphqlClient";

/* ─────────────── Fragmentos de campos ─────────────── */

/* NOTE: `dateOfBirth` se omite temporalmente. Algunos registros en la DB tienen
   la fecha guardada como "YYYY-MM-DD" (sin hora), que el scalar DateTime del
   backend no puede serializar y hace fallar toda la query. Reponer este campo
   cuando el backend migre esos registros a ISO-8601 completo. */
const PLAYER_FIELDS = `
  id
  firstName
  lastName
  nationality
  position
  shirtNumber
  heightCm
  weightKg
  preferredFoot
  isActive
  dataTier
  teamId
  createdAt
`;

const META_FIELDS = `total page limit totalPages hasNextPage hasPreviousPage`;

const PLAYERS_QUERY = `
  query Players($page: Int, $limit: Int) {
    players(page: $page, limit: $limit) {
      items { ${PLAYER_FIELDS} }
      meta { ${META_FIELDS} }
    }
  }
`;

const PLAYER_QUERY = `
  query Player($id: ID!) {
    player(id: $id) { ${PLAYER_FIELDS} }
  }
`;

const PLAYER_CREATE = `
  mutation PlayerCreate($input: CreatePlayerInput!) {
    playerCreate(input: $input) { ${PLAYER_FIELDS} }
  }
`;

const PLAYER_UPDATE = `
  mutation PlayerUpdate($id: ID!, $input: UpdatePlayerInput!) {
    playerUpdate(id: $id, input: $input) { ${PLAYER_FIELDS} }
  }
`;

const PLAYER_DELETE = `
  mutation PlayerDelete($id: ID!) {
    playerDelete(id: $id)
  }
`;

/** Lista paginada de jugadores. Devuelve { items, meta }. */
export async function fetchPlayers({ page = 1, limit = 20, signal } = {}) {
  const data = await graphqlRequest(PLAYERS_QUERY, { page, limit }, { signal });
  return data.players;
}

/** Un jugador por id. */
export async function fetchPlayer(id, { signal } = {}) {
  const data = await graphqlRequest(PLAYER_QUERY, { id }, { signal });
  return data.player;
}

/**
 * Normaliza una fecha a ISO-8601 completo (con hora) para el scalar DateTime.
 * El backend rechaza "2000-01-01" (solo fecha); necesita "2000-01-01T00:00:00.000Z".
 * Acepta "YYYY-MM-DD", Date, o ISO ya completo; devuelve undefined si es vacío.
 */
function toDateTime(value) {
  if (!value) return undefined;
  if (value instanceof Date) return value.toISOString();
  const s = String(value).trim();
  if (!s) return undefined;
  /* Solo fecha (YYYY-MM-DD) → agregar hora UTC. */
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return `${s}T00:00:00.000Z`;
  /* Cualquier otra cosa: intentar parsear a Date; si falla, pasar tal cual. */
  const d = new Date(s);
  return Number.isNaN(d.getTime()) ? s : d.toISOString();
}

/** Aplica la normalización de dateOfBirth al input del jugador. */
function normalizePlayerInput(input) {
  if (input?.dateOfBirth === undefined) return input;
  const dob = toDateTime(input.dateOfBirth);
  const out = { ...input };
  if (dob === undefined) delete out.dateOfBirth;
  else out.dateOfBirth = dob;
  return out;
}

/**
 * Crea un jugador.
 * @param {{firstName: string, lastName: string, dateOfBirth: string, nationality: string, position: string, teamId?: string, shirtNumber?: number, heightCm?: number, weightKg?: number, preferredFoot?: string, dataTier?: string}} input
 * `firstName`, `lastName`, `dateOfBirth` (ISO), `nationality` y `position` son obligatorios.
 */
export async function createPlayer(input) {
  const data = await graphqlRequest(PLAYER_CREATE, { input: normalizePlayerInput(input) }, { auth: true });
  return data.playerCreate;
}

/**
 * Actualiza un jugador (campos opcionales; el id va aparte y también dentro de
 * input, como exige UpdatePlayerInput; admite además `isActive`).
 * @param {object} input
 */
export async function updatePlayer(id, input) {
  const data = await graphqlRequest(
    PLAYER_UPDATE,
    { id, input: normalizePlayerInput({ id, ...input }) },
    { auth: true },
  );
  return data.playerUpdate;
}

/** Elimina un jugador. Devuelve Boolean. */
export async function deletePlayer(id) {
  const data = await graphqlRequest(PLAYER_DELETE, { id }, { auth: true });
  return data.playerDelete;
}
