/**
 * Búsqueda global de la API GraphQL (jugadores, equipos y entrenadores).
 * Documento GraphQL + función de request (sin React). Público.
 *
 * Las competiciones se buscan aparte con `searchCompetitions` (competitionsApi).
 */
import { graphqlRequest } from "../../../lib/graphqlClient";

const SEARCH_QUERY = `
  query Search($query: String!, $limit: Int) {
    search(query: $query, limit: $limit) {
      players { id firstName lastName position teamId }
      teams { id name isNationalTeam }
      coaches { id firstName lastName currentTeamId }
    }
  }
`;

/** Busca por texto. Devuelve { players, teams, coaches }. */
export async function globalSearch(query, { limit = 10, signal } = {}) {
  const data = await graphqlRequest(SEARCH_QUERY, { query, limit }, { signal });
  return data.search;
}
