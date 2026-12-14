import { africaMapData } from "../../map/data/africaMapData";
import { AFRICA_COUNTRIES } from "../../map/data/africaCountries";

/**
 * Local editorial fallback/order for the countries shown in the sidebar.
 * The API may override selection, order and metadata; these entries guarantee
 * the home remains usable when the backend is unavailable.
 */
export const FEATURED_COUNTRIES = [
  { iso: "CM", slug: "cameroon", flagClass: "flag-cm", emoji: "🇨🇲" },
  { iso: "NG", slug: "nigeria", flagClass: "flag-ng", emoji: "🇳🇬" },
  { iso: "EG", slug: "egypt", flagClass: "flag-eg", emoji: "🇪🇬" },
  { iso: "SN", slug: "senegal", flagClass: "flag-sn", emoji: "🇸🇳" },
  { iso: "GH", slug: "ghana", flagClass: "flag-gh", emoji: "🇬🇭" },
  { iso: "ZA", slug: "south-africa", flagClass: "flag-za", emoji: "🇿🇦" },
];

const LOCAL_FLAG_ISOS = new Set(FEATURED_COUNTRIES.map((c) => c.iso));

/**
 * Merges an editorial API row with the canonical local country and legacy
 * map metadata. The map needs a known ISO/slug to fly to the right place, so
 * the API never decides those identifiers.
 */
export function toFeaturedCountry(row) {
  const apiCountry = row?.country ?? row ?? {};
  const iso = String(apiCountry.isoCode ?? apiCountry.iso ?? "").toUpperCase();
  const local = AFRICA_COUNTRIES[iso];
  if (!local) return null;

  const mapData = africaMapData.countries[local.slug] ?? {};
  const localFlag = LOCAL_FLAG_ISOS.has(iso)
    ? { flagClass: `flag-${iso.toLowerCase()}` }
    : {};
  return {
    ...mapData,
    ...local,
    ...localFlag,
    id: local.slug,
    iso,
    slug: local.slug,
    name: apiCountry.name || local.name,
    flagUrl: apiCountry.flagUrl ?? null,
    featuredReason: row?.featuredReason ?? null,
    displayOrder: row?.displayOrder ?? 0,
    // Real read-model counters when available; local values otherwise.
    clubs: apiCountry.totalClubs ?? local.clubs,
    players: apiCountry.totalPlayers ?? local.players,
    divisions: apiCountry.totalDivisions ?? local.divisions,
    topDivisionClubs: apiCountry.topDivisionClubs ?? null,
    league: mapData.league ?? null,
    afcon: mapData.afcon ?? null,
  };
}

/** Builds the six local entries without requiring a network call. */
export function localFeaturedCountries() {
  return FEATURED_COUNTRIES.map((entry, index) => {
    const local = AFRICA_COUNTRIES[entry.iso];
    const mapData = africaMapData.countries[local.slug] ?? {};
    return {
      ...entry,
      ...mapData,
      ...local,
      id: local.slug,
      iso: entry.iso,
      slug: entry.slug,
      flagClass: entry.flagClass,
      emoji: entry.emoji,
      featuredReason: null,
      displayOrder: index,
    };
  });
}