/**
 * Public and admin access to the editorial `featuredCountries` collection.
 * The Home section uses this as source of truth, with the local curated list
 * as a resilient fallback.
 */
import { graphqlRequest } from "../../../lib/graphqlClient";

const FEATURED_COUNTRY_FIELDS = `
  id
  countryId
  featuredReason
  displayOrder
  isActive
  createdAt
  updatedAt
  country { id name isoCode slug flagUrl cafMember }
  countryStats { id name isoCode slug flagUrl cafMember continentCode totalClubs totalPlayers totalDivisions topDivisionClubs }
`;

const FEATURED_COUNTRIES_QUERY = `
  query FeaturedCountries($page: Int, $limit: Int, $activeOnly: Boolean) {
    featuredCountries(page: $page, limit: $limit, activeOnly: $activeOnly) {
      items { ${FEATURED_COUNTRY_FIELDS} }
      meta { total page limit totalPages hasNextPage hasPreviousPage }
    }
  }
`;

const FEATURED_COUNTRY_CREATE = `
  mutation FeaturedCountryCreate($input: CreateFeaturedCountryInput!) {
    featuredCountryCreate(input: $input) { ${FEATURED_COUNTRY_FIELDS} }
  }
`;

const FEATURED_COUNTRY_UPDATE = `
  mutation FeaturedCountryUpdate($input: UpdateFeaturedCountryInput!) {
    featuredCountryUpdate(input: $input) { ${FEATURED_COUNTRY_FIELDS} }
  }
`;

const FEATURED_COUNTRY_DELETE = `
  mutation FeaturedCountryDelete($id: ID!) {
    featuredCountryDelete(id: $id)
  }
`;

export async function fetchFeaturedCountries({ page = 1, limit = 50, activeOnly = false, signal } = {}) {
  const data = await graphqlRequest(
    FEATURED_COUNTRIES_QUERY,
    { page, limit, activeOnly },
    { signal },
  );
  return data.featuredCountries;
}

export async function createFeaturedCountry(input) {
  const data = await graphqlRequest(
    FEATURED_COUNTRY_CREATE,
    { input },
    { auth: true },
  );
  return data.featuredCountryCreate;
}

export async function updateFeaturedCountry(input) {
  const data = await graphqlRequest(
    FEATURED_COUNTRY_UPDATE,
    { input },
    { auth: true },
  );
  return data.featuredCountryUpdate;
}

export async function deleteFeaturedCountry(id) {
  const data = await graphqlRequest(
    FEATURED_COUNTRY_DELETE,
    { id },
    { auth: true },
  );
  return data.featuredCountryDelete;
}

export { FEATURED_COUNTRY_FIELDS };