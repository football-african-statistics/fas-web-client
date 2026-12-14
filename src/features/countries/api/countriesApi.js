/**
 * Acceso a los recursos `countries` y `continents` de la API GraphQL.
 * Documentos GraphQL + funciones de request (sin React).
 */
import { graphqlRequest } from "../../../lib/graphqlClient";

/* ─────────────── Documentos ─────────────── */

const COUNTRY_FIELDS = `
  id
  name
  isoCode
  slug
  flagUrl
  cafMember
  continent { id name code }
`;

const COUNTRIES_QUERY = `
  query Countries($page: Int, $limit: Int) {
    countries(page: $page, limit: $limit) {
      items { ${COUNTRY_FIELDS} }
      meta { total page limit totalPages hasNextPage hasPreviousPage }
    }
  }
`;

const COUNTRY_QUERY = `
  query Country($id: ID!) {
    country(id: $id) { ${COUNTRY_FIELDS} }
  }
`;

const CONTINENTS_QUERY = `
  query Continents($page: Int, $limit: Int, $name: String) {
    continents(page: $page, limit: $limit, name: $name) {
      items { id name code slug }
      meta { total page limit totalPages hasNextPage hasPreviousPage }
    }
  }
`;

const CONTINENT_MAP_QUERY = `
  query ContinentMap($continentCode: String) {
    continentMap(continentCode: $continentCode) {
      id
      name
      isoCode
      flagUrl
      cafMember
      continentCode
      slug
      totalClubs
      totalPlayers
      totalDivisions
      topDivisionClubs
    }
  }
`;

/* ─────────────── Requests ─────────────── */

/** Lista paginada de países. Devuelve { items, meta }. */
export async function fetchCountries({ page = 1, limit = 20, signal } = {}) {
  const data = await graphqlRequest(COUNTRIES_QUERY, { page, limit }, { signal });
  return data.countries;
}

/** Un país por id. */
export async function fetchCountry(id, { signal } = {}) {
  const data = await graphqlRequest(COUNTRY_QUERY, { id }, { signal });
  return data.country;
}

/** Lista paginada de continentes. `name` filtra por nombre. Devuelve { items, meta }. */
export async function fetchContinents({ page = 1, limit = 20, name, signal } = {}) {
  const data = await graphqlRequest(CONTINENTS_QUERY, { page, limit, name }, { signal });
  return data.continents;
}

/**
 * Países de un continente con estadísticas agregadas (para el mapa / hover).
 * `continentCode` opcional (p.ej. "AF"); sin él la API decide el alcance.
 * Devuelve un array de CountryStatsType.
 */
export async function fetchContinentMap({ continentCode, signal } = {}) {
  const data = await graphqlRequest(CONTINENT_MAP_QUERY, { continentCode }, { signal });
  return data.continentMap;
}

/**
 * Adapta un CountryType de la API a la forma que consume la UI mock
 * (src/data/countries.js usa `code` + `flag`). Útil al migrar páginas.
 * Los campos que la API no expone (clubs, league, afcon) quedan undefined.
 */
export function mapCountryToUi(country) {
  if (!country) return null;
  return {
    id: country.id,
    code: country.isoCode,
    name: country.name,
    flagUrl: country.flagUrl,
    cafMember: country.cafMember,
    continent: country.continent?.name,
  };
}

/**
 * Adapta un CountryStatsType (de continentMap) a la forma de la UI, incluyendo
 * los contadores agregados que antes eran mock (clubs, jugadores, divisiones).
 */
export function mapCountryStatsToUi(stats) {
  if (!stats) return null;
  return {
    id: stats.id,
    code: stats.isoCode,
    name: stats.name,
    flagUrl: stats.flagUrl,
    cafMember: stats.cafMember,
    continentCode: stats.continentCode,
    slug: stats.slug,
    totalClubs: stats.totalClubs,
    totalPlayers: stats.totalPlayers,
    totalDivisions: stats.totalDivisions,
    topDivisionClubs: stats.topDivisionClubs,
  };
}

/* ─────────────── CRUD (SUPER_ADMIN, auth: true) ─────────────── */

const CONTINENT_FIELDS = `id name code slug`;

const CONTINENT_CREATE = `
  mutation ContinentCreate($input: CreateContinentInput!) {
    continentCreate(input: $input) { ${CONTINENT_FIELDS} }
  }
`;

// Nota: continentUpdate NO lleva `id` como argumento suelto (a diferencia del
// resto); el id va dentro del input (UpdateContinentInput.id).
const CONTINENT_UPDATE = `
  mutation ContinentUpdate($input: UpdateContinentInput!) {
    continentUpdate(input: $input) { ${CONTINENT_FIELDS} }
  }
`;

const CONTINENT_DELETE = `
  mutation ContinentDelete($id: ID!) {
    continentDelete(id: $id)
  }
`;

/** Crea un continente. @param {{name: string, code: string}} input */
export async function createContinent(input) {
  const data = await graphqlRequest(CONTINENT_CREATE, { input }, { auth: true });
  return data.continentCreate;
}

/**
 * Actualiza un continente. El id va DENTRO del input (no como arg suelto).
 * @param {{id: string, name?: string, code?: string}} input
 */
export async function updateContinent(input) {
  const data = await graphqlRequest(CONTINENT_UPDATE, { input }, { auth: true });
  return data.continentUpdate;
}

/** Elimina un continente. Devuelve Boolean. */
export async function deleteContinent(id) {
  const data = await graphqlRequest(CONTINENT_DELETE, { id }, { auth: true });
  return data.continentDelete;
}

const COUNTRY_CREATE = `
  mutation CountryCreate($input: CreateCountryInput!) {
    countryCreate(input: $input) { ${COUNTRY_FIELDS} }
  }
`;

const COUNTRY_UPDATE = `
  mutation CountryUpdate($input: UpdateCountryInput!) {
    countryUpdate(input: $input) { ${COUNTRY_FIELDS} }
  }
`;

const COUNTRY_DELETE = `
  mutation CountryDelete($id: ID!) {
    countryDelete(id: $id)
  }
`;

/** Crea un país. @param {{continentId: string, name: string, isoCode: string, cafMember: boolean}} input */
export async function createCountry(input) {
  const data = await graphqlRequest(COUNTRY_CREATE, { input }, { auth: true });
  return data.countryCreate;
}

/**
 * Actualiza un país (campos opcionales; el id va dentro de
 * input, como exige UpdateCountryInput).
 * @param {{name?: string, isoCode?: string, cafMember?: boolean, continentId?: string}} input
 */
export async function updateCountry(id, input) {
  const data = await graphqlRequest(
    COUNTRY_UPDATE,
    { input: { id, ...input } },
    { auth: true },
  );
  return data.countryUpdate;
}

/** Elimina un país. Devuelve Boolean. */
export async function deleteCountry(id) {
  const data = await graphqlRequest(COUNTRY_DELETE, { id }, { auth: true });
  return data.countryDelete;
}
