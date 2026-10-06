import LEAGUES from "./womenLeagues.json";
import { nationalCrestOf, nationalCrestUrl, nationalBadgeUrl } from "../../nationalTeams/data/teams";

/**
 * Ligas femeninas de los países africanos (Wikipedia / Wikidata,
 * `pnpm data:women-leagues`): { name, sponsorName?, wiki, founded?,
 * teamsCount?, champion?, logo?, teams: [[club]] } por ISO. Sin liga
 * publicada, el país no figura (pendiente).
 */
export const WOMEN_LEAGUES = LEAGUES;
export const womenLeagueOf = (iso) => (iso ? LEAGUES[String(iso).toUpperCase()] ?? null : null);

/** Logo de la liga o, si no tiene, escudo de la selección femenina / federación. */
export const womenLeagueLogoUrl = (iso) => {
  const up = String(iso).toUpperCase();
  if (LEAGUES[up]?.logo) return `${import.meta.env.BASE_URL}logos/women/${up.toLowerCase()}.png`;
  return nationalCrestOf(up, "women") ? nationalCrestUrl(up, "women") : nationalBadgeUrl(up);
};

const WAFCON_RE = /Africa (Women )?Cup of Nations|Women's Africa Cup/i;

/** Copa Africana femenina de una selección (palmarés de Wikipedia), o null. */
export const wafconOf = (team) => team?.competitions?.find((c) => WAFCON_RE.test(c.name)) ?? null;

/** Años de título de un "best" del tipo "Champions (1998, 2000…)". */
export const titleYears = (best) => (/^Champions/i.test(best ?? "") ? (String(best).match(/\b(19|20)\d\d\b/g) ?? []).map(Number) : []);
