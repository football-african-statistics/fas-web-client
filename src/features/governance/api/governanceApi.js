/**
 * Acceso a la jerarquía de gobernanza del fútbol de la API GraphQL:
 * confederaciones, federaciones y asociaciones.
 * Documentos GraphQL + funciones de request (sin React).
 *
 * Relaciones: Federation -> Confederation, Association -> Confederation.
 * Las mutations CRUD requieren Bearer token (auth: true).
 */
import { graphqlRequest } from "../../../lib/graphqlClient";

/* ─────────────── Fragmentos de campos ─────────────── */

const CONFEDERATION_FIELDS = `
  id
  name
  acronym
  createdAt
`;

/* NOTE: `countryCode` se omite temporalmente. Las federaciones sembradas lo
   tienen en null, pero el schema lo declara String! (non-nullable), lo que hace
   fallar toda la query. Reponer cuando el backend lo haga nullable o rellene los datos. */
const FEDERATION_FIELDS = `
  id
  name
  confederation { id name acronym }
  createdAt
`;

const ASSOCIATION_FIELDS = `
  id
  name
  code
  slug
  confederation { id name acronym }
  createdAt
`;

const META_FIELDS = `total page limit totalPages hasNextPage hasPreviousPage`;

/* ─────────────── Confederaciones ─────────────── */

const CONFEDERATIONS_QUERY = `
  query Confederations($page: Int, $limit: Int) {
    confederations(page: $page, limit: $limit) {
      items { ${CONFEDERATION_FIELDS} }
      meta { ${META_FIELDS} }
    }
  }
`;

const CONFEDERATION_QUERY = `
  query Confederation($id: ID!) {
    confederation(id: $id) { ${CONFEDERATION_FIELDS} }
  }
`;

const CONFEDERATION_CREATE = `
  mutation ConfederationCreate($input: CreateConfederationInput!) {
    confederationCreate(input: $input) { ${CONFEDERATION_FIELDS} }
  }
`;

const CONFEDERATION_UPDATE = `
  mutation ConfederationUpdate($id: ID!, $input: UpdateConfederationInput!) {
    confederationUpdate(id: $id, input: $input) { ${CONFEDERATION_FIELDS} }
  }
`;

const CONFEDERATION_DELETE = `
  mutation ConfederationDelete($id: ID!) {
    confederationDelete(id: $id)
  }
`;

/** Lista paginada de confederaciones. Devuelve { items, meta }. */
export async function fetchConfederations({ page = 1, limit = 20, signal } = {}) {
  const data = await graphqlRequest(CONFEDERATIONS_QUERY, { page, limit }, { signal });
  return data.confederations;
}

/** Una confederación por id. */
export async function fetchConfederation(id, { signal } = {}) {
  const data = await graphqlRequest(CONFEDERATION_QUERY, { id }, { signal });
  return data.confederation;
}

/** Crea una confederación. @param {{name, acronym}} input */
export async function createConfederation(input) {
  const data = await graphqlRequest(CONFEDERATION_CREATE, { input }, { auth: true });
  return data.confederationCreate;
}

/** Actualiza una confederación. @param {{name?, acronym?}} input (id va aparte y también en input) */
export async function updateConfederation(id, input) {
  const data = await graphqlRequest(
    CONFEDERATION_UPDATE,
    { id, input: { id, ...input } },
    { auth: true },
  );
  return data.confederationUpdate;
}

/** Elimina una confederación. Devuelve Boolean. */
export async function deleteConfederation(id) {
  const data = await graphqlRequest(CONFEDERATION_DELETE, { id }, { auth: true });
  return data.confederationDelete;
}

/* ─────────────── Federaciones ─────────────── */

const FEDERATIONS_QUERY = `
  query Federations($page: Int, $limit: Int) {
    federations(page: $page, limit: $limit) {
      items { ${FEDERATION_FIELDS} }
      meta { ${META_FIELDS} }
    }
  }
`;

const FEDERATION_QUERY = `
  query Federation($id: ID!) {
    federation(id: $id) { ${FEDERATION_FIELDS} }
  }
`;

const FEDERATION_CREATE = `
  mutation FederationCreate($input: CreateFederationInput!) {
    federationCreate(input: $input) { ${FEDERATION_FIELDS} }
  }
`;

const FEDERATION_UPDATE = `
  mutation FederationUpdate($id: ID!, $input: UpdateFederationInput!) {
    federationUpdate(id: $id, input: $input) { ${FEDERATION_FIELDS} }
  }
`;

const FEDERATION_DELETE = `
  mutation FederationDelete($id: ID!) {
    federationDelete(id: $id)
  }
`;

/** Lista paginada de federaciones. Devuelve { items, meta }. */
export async function fetchFederations({ page = 1, limit = 20, signal } = {}) {
  const data = await graphqlRequest(FEDERATIONS_QUERY, { page, limit }, { signal });
  return data.federations;
}

/** Una federación por id. */
export async function fetchFederation(id, { signal } = {}) {
  const data = await graphqlRequest(FEDERATION_QUERY, { id }, { signal });
  return data.federation;
}

/**
 * Crea una federación.
 * @param {{name: string, code: string, confederationId: string, associationId: string, countryId: string}} input
 * Todos los campos son obligatorios (CreateFederationInput). `countryId`/
 * `associationId`/`confederationId` son IDs de entidades existentes, no códigos.
 * Nota: `countryCode` es solo un campo de salida de FederationType, NO de entrada.
 */
export async function createFederation(input) {
  const data = await graphqlRequest(FEDERATION_CREATE, { input }, { auth: true });
  return data.federationCreate;
}

/**
 * Actualiza una federación (campos opcionales; el id va aparte y también dentro
 * de input, como exige UpdateFederationInput).
 * @param {{name?: string, code?: string, confederationId?: string, associationId?: string, countryId?: string}} input
 */
export async function updateFederation(id, input) {
  const data = await graphqlRequest(
    FEDERATION_UPDATE,
    { id, input: { id, ...input } },
    { auth: true },
  );
  return data.federationUpdate;
}

/** Elimina una federación. Devuelve Boolean. */
export async function deleteFederation(id) {
  const data = await graphqlRequest(FEDERATION_DELETE, { id }, { auth: true });
  return data.federationDelete;
}

/* ─────────────── Asociaciones ─────────────── */

const ASSOCIATIONS_QUERY = `
  query Associations($page: Int, $limit: Int) {
    associations(page: $page, limit: $limit) {
      items { ${ASSOCIATION_FIELDS} }
      meta { ${META_FIELDS} }
    }
  }
`;

const ASSOCIATION_QUERY = `
  query Association($id: ID!) {
    association(id: $id) { ${ASSOCIATION_FIELDS} }
  }
`;

const ASSOCIATION_CREATE = `
  mutation AssociationCreate($input: CreateAssociationInput!) {
    associationCreate(input: $input) { ${ASSOCIATION_FIELDS} }
  }
`;

const ASSOCIATION_UPDATE = `
  mutation AssociationUpdate($id: ID!, $input: UpdateAssociationInput!) {
    associationUpdate(id: $id, input: $input) { ${ASSOCIATION_FIELDS} }
  }
`;

const ASSOCIATION_DELETE = `
  mutation AssociationDelete($id: ID!) {
    associationDelete(id: $id)
  }
`;

/** Lista paginada de asociaciones. Devuelve { items, meta }. */
export async function fetchAssociations({ page = 1, limit = 20, signal } = {}) {
  const data = await graphqlRequest(ASSOCIATIONS_QUERY, { page, limit }, { signal });
  return data.associations;
}

/** Una asociación por id. */
export async function fetchAssociation(id, { signal } = {}) {
  const data = await graphqlRequest(ASSOCIATION_QUERY, { id }, { signal });
  return data.association;
}

/** Crea una asociación. @param {{name, code, confederationId}} input */
export async function createAssociation(input) {
  const data = await graphqlRequest(ASSOCIATION_CREATE, { input }, { auth: true });
  return data.associationCreate;
}

/** Actualiza una asociación. @param {{name?, code?, confederationId?}} input */
export async function updateAssociation(id, input) {
  const data = await graphqlRequest(
    ASSOCIATION_UPDATE,
    { id, input: { id, ...input } },
    { auth: true },
  );
  return data.associationUpdate;
}

/** Elimina una asociación. Devuelve Boolean. */
export async function deleteAssociation(id) {
  const data = await graphqlRequest(ASSOCIATION_DELETE, { id }, { auth: true });
  return data.associationDelete;
}
