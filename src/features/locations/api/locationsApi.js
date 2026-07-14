/**
 * Acceso a las entidades de ubicación de la API GraphQL: ciudades y estadios.
 * Documentos GraphQL + funciones de request (sin React).
 *
 * Relaciones: City -> Country, Stadium -> City.
 * Las mutations CRUD requieren Bearer token (auth: true) y rol SUPER_ADMIN.
 */
import { graphqlRequest } from "../../../lib/graphqlClient";

/* ─────────────── Fragmentos de campos ─────────────── */

const CITY_FIELDS = `
  id
  name
  slug
  createdAt
  country { id name isoCode }
`;

const STADIUM_FIELDS = `
  id
  name
  capacity
  slug
  createdAt
  city { id name }
`;

const META_FIELDS = `total page limit totalPages hasNextPage hasPreviousPage`;

/* ─────────────── Ciudades ─────────────── */

const CITIES_QUERY = `
  query Cities($page: Int, $limit: Int) {
    cities(page: $page, limit: $limit) {
      items { ${CITY_FIELDS} }
      meta { ${META_FIELDS} }
    }
  }
`;

const CITY_QUERY = `
  query City($id: ID!) {
    city(id: $id) { ${CITY_FIELDS} }
  }
`;

const CITY_CREATE = `
  mutation CityCreate($input: CreateCityInput!) {
    cityCreate(input: $input) { ${CITY_FIELDS} }
  }
`;

const CITY_UPDATE = `
  mutation CityUpdate($id: ID!, $input: UpdateCityInput!) {
    cityUpdate(id: $id, input: $input) { ${CITY_FIELDS} }
  }
`;

const CITY_DELETE = `
  mutation CityDelete($id: ID!) {
    cityDelete(id: $id)
  }
`;

/** Lista paginada de ciudades. Devuelve { items, meta }. */
export async function fetchCities({ page = 1, limit = 20, signal } = {}) {
  const data = await graphqlRequest(CITIES_QUERY, { page, limit }, { signal });
  return data.cities;
}

/** Una ciudad por id. */
export async function fetchCity(id, { signal } = {}) {
  const data = await graphqlRequest(CITY_QUERY, { id }, { signal });
  return data.city;
}

/**
 * Crea una ciudad.
 * @param {{name: string, countryId: string}} input — ambos obligatorios
 * (`countryId` es el id de un país existente).
 */
export async function createCity(input) {
  const data = await graphqlRequest(CITY_CREATE, { input }, { auth: true });
  return data.cityCreate;
}

/**
 * Actualiza una ciudad (campos opcionales; el id va aparte y también dentro de
 * input, como exige UpdateCityInput).
 * @param {{name?: string, countryId?: string}} input
 */
export async function updateCity(id, input) {
  const data = await graphqlRequest(
    CITY_UPDATE,
    { id, input: { id, ...input } },
    { auth: true },
  );
  return data.cityUpdate;
}

/** Elimina una ciudad. Devuelve Boolean. */
export async function deleteCity(id) {
  const data = await graphqlRequest(CITY_DELETE, { id }, { auth: true });
  return data.cityDelete;
}

/* ─────────────── Estadios ─────────────── */

const STADIUMS_QUERY = `
  query Stadiums($page: Int, $limit: Int) {
    stadiums(page: $page, limit: $limit) {
      items { ${STADIUM_FIELDS} }
      meta { ${META_FIELDS} }
    }
  }
`;

const STADIUM_QUERY = `
  query Stadium($id: ID!) {
    stadium(id: $id) { ${STADIUM_FIELDS} }
  }
`;

const STADIUM_CREATE = `
  mutation StadiumCreate($input: CreateStadiumInput!) {
    stadiumCreate(input: $input) { ${STADIUM_FIELDS} }
  }
`;

const STADIUM_UPDATE = `
  mutation StadiumUpdate($id: ID!, $input: UpdateStadiumInput!) {
    stadiumUpdate(id: $id, input: $input) { ${STADIUM_FIELDS} }
  }
`;

const STADIUM_DELETE = `
  mutation StadiumDelete($id: ID!) {
    stadiumDelete(id: $id)
  }
`;

/** Lista paginada de estadios. Devuelve { items, meta }. */
export async function fetchStadiums({ page = 1, limit = 20, signal } = {}) {
  const data = await graphqlRequest(STADIUMS_QUERY, { page, limit }, { signal });
  return data.stadiums;
}

/** Un estadio por id. */
export async function fetchStadium(id, { signal } = {}) {
  const data = await graphqlRequest(STADIUM_QUERY, { id }, { signal });
  return data.stadium;
}

/**
 * Crea un estadio.
 * @param {{name: string, cityId: string, capacity?: number}} input — `name` y
 * `cityId` obligatorios (`cityId` es el id de una ciudad existente); `capacity`
 * es opcional (entero).
 */
export async function createStadium(input) {
  const data = await graphqlRequest(STADIUM_CREATE, { input }, { auth: true });
  return data.stadiumCreate;
}

/**
 * Actualiza un estadio (campos opcionales; el id va aparte y también dentro de
 * input, como exige UpdateStadiumInput).
 * @param {{name?: string, cityId?: string, capacity?: number}} input
 */
export async function updateStadium(id, input) {
  const data = await graphqlRequest(
    STADIUM_UPDATE,
    { id, input: { id, ...input } },
    { auth: true },
  );
  return data.stadiumUpdate;
}

/** Elimina un estadio. Devuelve Boolean. */
export async function deleteStadium(id) {
  const data = await graphqlRequest(STADIUM_DELETE, { id }, { auth: true });
  return data.stadiumDelete;
}
