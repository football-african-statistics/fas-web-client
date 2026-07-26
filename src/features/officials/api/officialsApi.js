/**
 * Acceso a árbitros de la API GraphQL.
 * Documentos GraphQL + funciones de request (sin React).
 *
 * Relación: Referee -> Federation.
 * Las mutations CRUD requieren Bearer token (auth: true) y rol SUPER_ADMIN.
 * OJO: `refereeUpdate` recibe SOLO `input` (con el id dentro), a diferencia de
 * las demás entidades que llevan un arg `id` aparte.
 */
import { graphqlRequest } from "../../../lib/graphqlClient";

const REFEREE_FIELDS = `
  id
  federationId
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
