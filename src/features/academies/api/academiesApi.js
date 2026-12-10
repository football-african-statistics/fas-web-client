import { graphqlRequest } from "../../../lib/graphqlClient";

const ACADEMIES_QUERY = `query Academies($page: Int, $limit: Int, $name: String, $countryCode: String, $gender: String) {
  academies(page: $page, limit: $limit, name: $name, countryCode: $countryCode, gender: $gender) {
    items {
      id name countryCode federationId city founded founder website gender
      ageGroups description logoUrl seniorTeamId seniorTeam { id name slug countryCode }
      userId slug createdAt updatedAt
    }
    meta { total page limit totalPages hasNextPage hasPreviousPage }
  }
}`;

const ACADEMY_QUERY = `query Academy($id: ID!) {
  academy(id: $id) {
    id name countryCode federationId city founded founder website gender
    ageGroups description logoUrl seniorTeamId seniorTeam { id name slug countryCode }
    userId slug createdAt updatedAt
  }
}`;

/**
 * Maps the backend academy shape to the shape used by the existing directory.
 * The directory is intentionally tolerant: missing fields stay null/empty.
 */
export function toAcademy(item) {
  if (!item) return null;
  const gender = item.gender === "MALE" ? "M" : item.gender === "FEMALE" ? "F" : item.gender === "MIXED" ? "mixed" : null;
  return {
    id: item.id,
    name: item.name,
    iso: item.countryCode,
    city: item.city ?? null,
    founded: item.founded ? String(item.founded) : null,
    founder: item.founder ?? null,
    website: item.website ?? null,
    gender,
    leagues: [],
    ageGroups: item.ageGroups ?? [],
    squad: [],
    club: null,
    description: item.description ?? null,
    wiki: null,
    source: "API",
    logoUrl: item.logoUrl ?? null,
    seniorTeamId: item.seniorTeamId ?? null,
    seniorTeam: item.seniorTeam ?? null,
    federationId: item.federationId ?? null,
    slug: item.slug,
    mock: [],
  };
}

export async function fetchAcademies({ page = 1, limit = 200, name, countryCode, gender } = {}) {
  const data = await graphqlRequest(
    ACADEMIES_QUERY,
    {
      page,
      limit,
      ...(name?.trim() ? { name: name.trim() } : {}),
      ...(countryCode ? { countryCode } : {}),
      ...(gender ? { gender } : {}),
    },
    { auth: false },
  );
  const result = data.academies;
  return {
    items: (result?.items ?? []).map(toAcademy),
    meta: result?.meta ?? { total: 0, page, limit, totalPages: 0, hasNextPage: false, hasPreviousPage: false },
  };
}

export async function fetchAcademy(id) {
  const data = await graphqlRequest(ACADEMY_QUERY, { id }, { auth: false });
  return toAcademy(data.academy);
}
