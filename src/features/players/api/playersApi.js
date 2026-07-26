/**
 * Acceso a jugadores de la API GraphQL.
 * Documentos GraphQL + funciones de request (sin React).
 *
 * Relación: Player -> Team (opcional, agente libre si no tiene teamId).
 * Las mutations CRUD requieren Bearer token (auth: true) y rol SUPER_ADMIN.
 */
import { graphqlRequest } from "../../../lib/graphqlClient";

/* ─────────────── Fragmentos de campos ─────────────── */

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
 * Crea un jugador.
 * @param {{firstName: string, lastName: string, dateOfBirth: string, nationality: string, position: string, teamId?: string, shirtNumber?: number, heightCm?: number, weightKg?: number, preferredFoot?: string, dataTier?: string}} input
 * `firstName`, `lastName`, `dateOfBirth` (ISO), `nationality` y `position` son obligatorios.
 */
export async function createPlayer(input) {
  const data = await graphqlRequest(PLAYER_CREATE, { input }, { auth: true });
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
    { id, input: { id, ...input } },
    { auth: true },
  );
  return data.playerUpdate;
}

/** Elimina un jugador. Devuelve Boolean. */
export async function deletePlayer(id) {
  const data = await graphqlRequest(PLAYER_DELETE, { id }, { auth: true });
  return data.playerDelete;
}
