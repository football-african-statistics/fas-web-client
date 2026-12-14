import { africaMapData } from "../../map/data/africaMapData";
import { AFRICA_COUNTRIES } from "../../map/data/africaCountries";
import { competitionOf, AFCON_RE, titlesOf, teamOf } from "../../nationalTeams/data/teams";

/**
 * Short Home labels for the six curated countries. Numbers are not stored
 * here: `clubs` comes from `countryStats.topDivisionClubs` in the GraphQL
 * read model; AFCON titles come from national-team honours.
 *
 * The local map data is only an offline fallback, not the source of truth.
 */
export const FEATURED_COUNTRY_STATS = {
  CM: { league: "Elite One" },
  NG: { league: "NPFL" },
  EG: { league: "EPL Egypt" },
  SN: { league: "Ligue 1" },
  GH: { league: "Ghana PL" },
  ZA: { league: "PSL" },
};

const yearsOf = (value) =>
  (String(value ?? "").match(/\b(19|20)\d{2}\b/g) ?? []).map(Number);

/**
 * Builds the stats line model for a featured country:
 *
 *   { clubs, league, afconTitles, afconLastTitleYear }
 *
 * `country.topDivisionClubs` is the API value. The local fallback is used
 * only when the backend is unavailable or the read model is not populated.
 */
export function buildFeaturedCountryStats(country, overrides = {}) {
  if (!country?.iso) return null;

  const iso = String(country.iso).toUpperCase();
  const local = AFRICA_COUNTRIES[iso];
  if (!local) return null;

  const editorial = FEATURED_COUNTRY_STATS[iso] ?? {};
  const mapData = africaMapData.countries[local.slug] ?? {};
  const afcon = competitionOf(teamOf(iso, "men"), AFCON_RE);
  const years = yearsOf(afcon?.best);
  const localTitles = titlesOf(afcon?.best);

  return {
    clubs:
      overrides.clubs ??
      country.topDivisionClubs ??
      local.clubs,
    league:
      overrides.league ??
      editorial.league ??
      country.league ??
      mapData.league ??
      null,
    afconTitles:
      overrides.afconTitles ??
      country.afconTitles ??
      localTitles,
    afconLastTitleYear:
      overrides.afconLastTitleYear ??
      country.afconLastTitleYear ??
      (years.length ? years[years.length - 1] : null),
    afconLabel:
      overrides.afconLabel ??
      country.afconLabel ??
      mapData.afcon ??
      null,
  };
}

/** Formats the stats line: "14 clubs · Elite One · 5× AFCON". */
export function formatFeaturedCountryStats(stats, t) {
  if (!stats) return "";

  const parts = [
    t("home.featuredStatsClubs", { count: stats.clubs ?? 0 }),
  ];

  if (stats.league) parts.push(stats.league);

  if (stats.afconTitles > 1) {
    parts.push(
      t("home.featuredAfconTitles", {
        count: stats.afconTitles,
        defaultValue: "{{count}}× AFCON",
      }),
    );
  } else if (stats.afconTitles === 1 && stats.afconLastTitleYear) {
    parts.push(
      t("home.featuredAfconChampion", {
        year: stats.afconLastTitleYear,
        defaultValue: "AFCON {{year}}",
      }),
    );
  } else if (stats.afconLabel && stats.afconLabel !== "0") {
    parts.push(stats.afconLabel);
  }

  return parts.join(" · ");
}