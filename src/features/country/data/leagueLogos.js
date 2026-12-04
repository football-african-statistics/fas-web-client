import LOGOS from "./leagueLogos.json";
import { nationalBadgeUrl } from "../../nationalTeams/data/teams";
import { womenLeagueLogoUrl } from "../../women/data/womenLeagues";
import { apiLeagueById } from "../../apiData/data/apiRegistry";

/**
 * Logos de las ligas nacionales (`pnpm data:logos`): ficheros en
 * public/logos/leagues/<id>.png y metadatos ({ file, license, source }) en
 * leagueLogos.json. Sin logo propio, el escudo de la federación del país
 * (el id empieza por su ISO: "gh-d1").
 */
export const leagueLogoUrl = (id) => {
  if (!id) return null;
  // Liga de la API: su logo o, sin él, el escudo de la federación de su país.
  const api = apiLeagueById(id);
  if (api) return api.league.logo ?? nationalBadgeUrl(api.iso);
  if (LOGOS[id]) return `${import.meta.env.BASE_URL}logos/leagues/${id}.png`;
  const women = /^([a-z]{2})-w\d$/.exec(id)?.[1];
  if (women) return womenLeagueLogoUrl(women);
  const iso = /^([a-z]{2})-d\d$/.exec(id)?.[1];
  return iso ? nationalBadgeUrl(iso.toUpperCase()) : null;
};
