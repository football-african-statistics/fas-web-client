import LOGOS from "./academyLogos.json";
import { nationalBadgeUrl } from "../../nationalTeams/data/teams";

/**
 * Logos de las academias (`pnpm data:logos`): ficheros en
 * public/logos/academies/<id>.png y metadatos ({ file, license, source }) en
 * academyLogos.json. Sin logo propio, el escudo de la federación de su país.
 */
export const academyLogoUrl = (id, iso) => {
  if (id && LOGOS[id]) return `${import.meta.env.BASE_URL}logos/academies/${id}.png`;
  return nationalBadgeUrl(iso);
};
