/**
 * Acceso a jugadores de la API GraphQL.
 * Documentos GraphQL + funciones de request (sin React).
 *
 * Relación: Player -> Team (opcional, agente libre si no tiene teamId).
 * Las mutations CRUD requieren Bearer token (auth: true) y rol SUPER_ADMIN.
 */
import { graphqlRequest } from "../../../lib/graphqlClient";
import { toDateTime } from "../../../lib/dateTime";

/* ─────────────── Fragmentos de campos ─────────────── */

/* `dateOfBirth` es DateOnly ("YYYY-MM-DD") desde el 3/10/2026; antes era un
   DateTime que fallaba con los registros sin hora y por eso no se pedía. */
const PLAYER_FIELDS = `
  id
  firstName
  lastName
  dateOfBirth
  nationality
  position
  shirtNumber
  heightCm
  weightKg
  preferredFoot
  isActive
  dataTier
  teamId
  userId
  marketValue
  isCaptain
  imageUrl
  email
  phone
  createdAt
`;

/* Solo en la ficha individual: caps internacionales, títulos y atributos. */
const PLAYER_DETAIL_FIELDS = `
  ${PLAYER_FIELDS}
  internationalCaps { id date teamId opponentTeamId competition }
  achievements { id title year teamId }
  attributeScores { id attributeId code displayName category scoreValue }
`;

const META_FIELDS = `total page limit totalPages hasNextPage hasPreviousPage`;

const PLAYERS_QUERY = `
  query Players($page: Int, $limit: Int, $name: String, $teamId: ID, $nationality: String, $position: String) {
    players(page: $page, limit: $limit, name: $name, teamId: $teamId, nationality: $nationality, position: $position) {
      items { ${PLAYER_FIELDS} }
      meta { ${META_FIELDS} }
    }
  }
`;

const PLAYER_QUERY = `
  query Player($id: ID!) {
    player(id: $id) { ${PLAYER_DETAIL_FIELDS} }
  }
`;

const PLAYER_CREATE = `
  mutation PlayerCreate($input: CreatePlayerInput!) {
    playerCreate(input: $input) { ${PLAYER_FIELDS} }
  }
`;

const PLAYER_UPDATE = `
  mutation PlayerUpdate($input: UpdatePlayerInput!) {
    playerUpdate(input: $input) { ${PLAYER_FIELDS} }
  }
`;

const PLAYER_DELETE = `
  mutation PlayerDelete($id: ID!) {
    playerDelete(id: $id)
  }
`;

/**
 * Lista paginada de jugadores. Devuelve { items, meta }.
 * Filtros opcionales: name (coincide con nombre o apellido), teamId,
 * nationality (ISO alpha-3) y position.
 */
export async function fetchPlayers(
  { page = 1, limit = 20, name, teamId, nationality, position, signal } = {},
) {
  const data = await graphqlRequest(
    PLAYERS_QUERY,
    { page, limit, name: name || null, teamId: teamId || null, nationality: nationality || null, position: position || null },
    { signal },
  );
  return data.players;
}

/** Un jugador por id. */
export async function fetchPlayer(id, { signal } = {}) {
  const data = await graphqlRequest(PLAYER_QUERY, { id }, { signal });
  return data.player;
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
 * Actualiza un jugador (campos opcionales; el id va dentro de
 * input, como exige UpdatePlayerInput; admite además `isActive`).
 * @param {object} input
 */
export async function updatePlayer(id, input) {
  const data = await graphqlRequest(
    PLAYER_UPDATE,
    { input: normalizePlayerInput({ id, ...input }) },
    { auth: true },
  );
  return data.playerUpdate;
}

/** Elimina un jugador. Devuelve Boolean. */
export async function deletePlayer(id) {
  const data = await graphqlRequest(PLAYER_DELETE, { id }, { auth: true });
  return data.playerDelete;
}

/* ─────────────── Vínculo cuenta ↔ jugador ─────────────── */

const MY_PLAYER_QUERY = `
  query MyPlayer {
    myPlayer { ${PLAYER_FIELDS} }
  }
`;

const PLAYER_LINK_USER = `
  mutation PlayerLinkUser($playerId: ID!, $userId: String) {
    playerLinkUser(playerId: $playerId, userId: $userId) { ${PLAYER_FIELDS} }
  }
`;

/** Ficha de jugador vinculada a la cuenta logueada (null si no hay). Requiere auth. */
export async function fetchMyPlayer({ signal } = {}) {
  const data = await graphqlRequest(MY_PLAYER_QUERY, {}, { auth: true, signal });
  return data.myPlayer;
}

/** Vincula un jugador a una cuenta (SUPER_ADMIN). `userId` null desvincula. */
export async function linkPlayerUser(playerId, userId) {
  const data = await graphqlRequest(PLAYER_LINK_USER, { playerId, userId: userId ?? null }, { auth: true });
  return data.playerLinkUser;
}
