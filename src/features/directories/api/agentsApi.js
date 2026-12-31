/**
 * Acceso al dominio de agentes FIFA de la API GraphQL (FP-79).
 * - `agents` es público y filtra por país, estado de licencia, nacionalidad y texto.
 * - `agent` devuelve la ficha pública.
 * - `agentContacts` requiere sesión y el permiso agents:contact (planes habilitados).
 */
import { graphqlRequest } from "../../../lib/graphqlClient";

const AGENT_FIELDS = `
  id
  name
  licenseNumber
  licenseStatus
  company
  nationality
  countryCode
  createdAt
  updatedAt
`;

const META_FIELDS = `total page limit totalPages hasNextPage hasPreviousPage`;

const AGENTS_QUERY = `
  query Agents($page: Int, $limit: Int, $name: String, $countryCode: String, $licenseStatus: String, $nationality: String) {
    agents(
      page: $page
      limit: $limit
      name: $name
      countryCode: $countryCode
      licenseStatus: $licenseStatus
      nationality: $nationality
    ) {
      items { ${AGENT_FIELDS} }
      meta { ${META_FIELDS} }
    }
  }
`;

const AGENT_QUERY = `
  query Agent($id: ID!) {
    agent(id: $id) { ${AGENT_FIELDS} }
  }
`;

const AGENT_CONTACTS_QUERY = `
  query AgentContacts($ids: [ID!]!) {
    agentContacts(ids: $ids) {
      agentId
      email
      phone
    }
  }
`;

const clean = (value) => {
  const trimmed = typeof value === "string" ? value.trim() : "";
  return trimmed || undefined;
};

export const AGENT_LICENSE_STATUSES = ["LICENSED", "SUSPENDED", "EXPIRED", "PENDING"];

export async function fetchAgents({
  page = 1,
  limit = 100,
  name,
  countryCode,
  licenseStatus,
  nationality,
  signal,
} = {}) {
  const variables = {
    page,
    limit,
    ...(clean(name) ? { name: clean(name) } : {}),
    ...(clean(countryCode) ? { countryCode: clean(countryCode).toUpperCase() } : {}),
    ...(clean(licenseStatus) ? { licenseStatus: clean(licenseStatus).toUpperCase() } : {}),
    ...(clean(nationality) ? { nationality: clean(nationality).toUpperCase() } : {}),
  };
  const data = await graphqlRequest(AGENTS_QUERY, variables, { auth: false, signal });
  const result = data.agents;
  return {
    items: result?.items ?? [],
    meta: result?.meta ?? { total: 0, page, limit, totalPages: 0, hasNextPage: false, hasPreviousPage: false },
  };
}

export async function fetchAgent(id, { signal } = {}) {
  const data = await graphqlRequest(AGENT_QUERY, { id }, { auth: false, signal });
  return data.agent ?? null;
}

/** Contact details for a list of agent ids. Requires auth + agents:contact permission. */
export async function fetchAgentContacts(ids, { signal } = {}) {
  if (!ids?.length) return [];
  const data = await graphqlRequest(AGENT_CONTACTS_QUERY, { ids }, { auth: true, signal });
  return data.agentContacts ?? [];
}
