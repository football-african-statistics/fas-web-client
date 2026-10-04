/**
 * Convocatorias de selección nacional de la API GraphQL.
 * Documentos GraphQL + funciones de request (sin React).
 *
 * Flujo: se crea la convocatoria (borrador) para un equipo → se añaden/quitan
 * jugadores → se publica. `squadCallUps(publishedOnly: true)` devuelve solo las
 * publicadas (vista pública). Las mutations requieren auth (SUPER_ADMIN).
 */
import { graphqlRequest } from "../../../lib/graphqlClient";
import { normalizeDates } from "../../../lib/dateTime";

const CALL_UP_FIELDS = `
  id
  teamId
  title
  competition
  windowStart
  windowEnd
  status
  publishedAt
  players { id playerId shirtNumber isCaptain }
  createdAt
  updatedAt
`;

const SQUAD_CALL_UPS_QUERY = `
  query SquadCallUps($teamId: ID!, $publishedOnly: Boolean) {
    squadCallUps(teamId: $teamId, publishedOnly: $publishedOnly) { ${CALL_UP_FIELDS} }
  }
`;

const SQUAD_CALL_UP_QUERY = `
  query SquadCallUp($id: ID!) {
    squadCallUp(id: $id) { ${CALL_UP_FIELDS} }
  }
`;

const SQUAD_CALL_UP_CREATE = `
  mutation SquadCallUpCreate($input: CreateSquadCallUpInput!) {
    squadCallUpCreate(input: $input) { ${CALL_UP_FIELDS} }
  }
`;

const SQUAD_CALL_UP_ADD_PLAYER = `
  mutation SquadCallUpAddPlayer($input: AddCallUpPlayerInput!) {
    squadCallUpAddPlayer(input: $input) { ${CALL_UP_FIELDS} }
  }
`;

const SQUAD_CALL_UP_REMOVE_PLAYER = `
  mutation SquadCallUpRemovePlayer($callUpPlayerId: ID!) {
    squadCallUpRemovePlayer(callUpPlayerId: $callUpPlayerId)
  }
`;

const SQUAD_CALL_UP_PUBLISH = `
  mutation SquadCallUpPublish($id: ID!) {
    squadCallUpPublish(id: $id) { ${CALL_UP_FIELDS} }
  }
`;

/** Convocatorias de un equipo. `publishedOnly` para la vista pública. */
export async function fetchSquadCallUps(teamId, { publishedOnly, signal } = {}) {
  const data = await graphqlRequest(SQUAD_CALL_UPS_QUERY, { teamId, publishedOnly }, { signal });
  return data.squadCallUps;
}

/** Una convocatoria por id (null si no existe). */
export async function fetchSquadCallUp(id, { signal } = {}) {
  const data = await graphqlRequest(SQUAD_CALL_UP_QUERY, { id }, { signal });
  return data.squadCallUp;
}

/**
 * Crea una convocatoria en borrador.
 * @param {{teamId: string, title: string, competition?: string, windowStart?: string, windowEnd?: string}} input
 * Las fechas de la ventana son DateTime en el input (se normalizan desde "YYYY-MM-DD").
 */
export async function createSquadCallUp(input) {
  const data = await graphqlRequest(
    SQUAD_CALL_UP_CREATE,
    { input: normalizeDates(input, ["windowStart", "windowEnd"]) },
    { auth: true },
  );
  return data.squadCallUpCreate;
}

/**
 * Añade un jugador a una convocatoria. Devuelve la convocatoria actualizada.
 * @param {{callUpId: string, playerId: string, shirtNumber?: number, isCaptain?: boolean}} input
 */
export async function addSquadCallUpPlayer(input) {
  const data = await graphqlRequest(SQUAD_CALL_UP_ADD_PLAYER, { input }, { auth: true });
  return data.squadCallUpAddPlayer;
}

/** Quita un jugador de una convocatoria (por el id de la fila, no del jugador). */
export async function removeSquadCallUpPlayer(callUpPlayerId) {
  const data = await graphqlRequest(SQUAD_CALL_UP_REMOVE_PLAYER, { callUpPlayerId }, { auth: true });
  return data.squadCallUpRemovePlayer;
}

/** Publica una convocatoria. Devuelve la convocatoria con `publishedAt`. */
export async function publishSquadCallUp(id) {
  const data = await graphqlRequest(SQUAD_CALL_UP_PUBLISH, { id }, { auth: true });
  return data.squadCallUpPublish;
}
