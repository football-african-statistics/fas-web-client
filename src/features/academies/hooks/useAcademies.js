import { useQuery } from "@tanstack/react-query";
import { fetchAcademies, fetchAcademy } from "../api/academiesApi";
import { ACADEMIES, findAcademy } from "../data/academies";

const normalizeName = (value) =>
  String(value ?? "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

const isUuid = (value) =>
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
    String(value ?? ""),
  );

export const academyKey = (academy) =>
  `${normalizeName(academy?.name)}|${String(academy?.iso ?? "").toUpperCase()}`;

/** API academy merged with its local reference (logo, Wikipedia data, squads). */
export function mergeAcademy(api, local) {
  if (!api) return local ?? null;
  if (!local) return api;
  return {
    ...local,
    ...api,
    // Keep the curated local id for logo lookup and legacy links; the API id
    // remains canonical in `id`.
    localId: local.id,
    // Keep richer fields from the local reference when the API has none.
    city: api.city ?? local.city,
    founded: api.founded ?? local.founded,
    founder: api.founder ?? local.founder,
    website: api.website ?? local.website,
    gender: api.gender ?? local.gender,
    ageGroups: api.ageGroups?.length ? api.ageGroups : local.ageGroups,
    description: api.description ?? local.description,
    logoUrl: api.logoUrl ?? local.logoUrl ?? null,
    seniorTeam: api.seniorTeam ?? local.seniorTeam ?? null,
    seniorTeamId: api.seniorTeamId ?? local.seniorTeamId ?? null,
    leagues: api.leagues?.length ? api.leagues : local.leagues,
    squad: api.squad?.length ? api.squad : local.squad,
    // The existing UI uses `club` for the senior-team link. Map the API
    // relation to that shape so academy pages keep their navigation. Keep
    // league metadata from the curated reference when available.
    club:
      api.seniorTeam?.id && api.seniorTeam?.slug
        ? {
            club: api.seniorTeam.slug,
            clubName: api.seniorTeam.name,
            league: api.seniorTeam.leagueSlug ?? local.club?.league ?? "",
            leagueName: api.seniorTeam.leagueName ?? local.club?.leagueName ?? "",
          }
        : api.club ?? local.club,
    wiki: local.wiki ?? null,
    mock: local.mock ?? [],
    source: api.source,
  };
}

const findLocalMatch = (api, usedLocal) =>
  ACADEMIES.find(
    (candidate) =>
      !usedLocal?.has(candidate.id) && academyKey(candidate) === academyKey(api),
  );

/**
 * Loads the academy directory from the API. If the API is unavailable or empty,
 * falls back to the curated/Wikipedia dataset so the public page never breaks.
 * API records are matched with local records by normalized name + country.
 */
export function useAcademies() {
  const query = useQuery({
    queryKey: ["academies", "directory"],
    queryFn: async () => (await fetchAcademies({ limit: 500 })).items,
    staleTime: 5 * 60_000,
  });

  const apiItems = query.data ?? [];
  const usedLocal = new Set();
  const mergedApi = apiItems.map((api) => {
    const local = findLocalMatch(api, usedLocal);
    if (local) usedLocal.add(local.id);
    return mergeAcademy(api, local);
  });

  // While loading or when the API is empty/unavailable, expose the curated
  // dataset. Once the API has data, it is the source of truth.
  const data = apiItems.length ? mergedApi : ACADEMIES;

  return {
    ...query,
    data,
    apiItems: mergedApi,
    isApi: apiItems.length > 0,
    hasApiData: apiItems.length > 0,
  };
}

/**
 * Loads one academy from the API, with local fallback by id. Local slugs are
 * resolved by name + country instead of being sent as UUIDs to GraphQL.
 */
export function useAcademy(id) {
  const local = findAcademy(id);
  const query = useQuery({
    queryKey: ["academies", "detail", id],
    queryFn: async () => {
      if (isUuid(id)) return fetchAcademy(id);
      if (!local) return null;
      const { items } = await fetchAcademies({
        name: local.name,
        countryCode: local.iso,
        limit: 50,
      });
      return items.find((item) => academyKey(item) === academyKey(local)) ?? null;
    },
    enabled: Boolean(id),
    staleTime: 5 * 60_000,
  });
  const api = query.data;
  const localMatch = local ?? (api ? findLocalMatch(api) : null);
  const merged = api ? mergeAcademy(api, localMatch) : local ?? null;
  return {
    ...query,
    data: merged,
  };
}

export { ACADEMIES };