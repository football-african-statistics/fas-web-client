import { crestOf, crestUrl } from "./clubCrests";
import { nationalBadgeUrl } from "../../nationalTeams/data/teams";

/** Logo de la CAF: lo que se muestra cuando no hay escudo ni logo (nunca iniciales). */
export const CAF_LOGO = `${import.meta.env.BASE_URL}logos/competitions/caf.png`;

/**
 * Escudo de un club; sin escudo propio, el de la federación de su país (como
 * con las ligas sin logo) y, sin país, el de la CAF.
 */
export const clubCrestSrc = (iso, name) => (crestOf(iso, name) ? crestUrl(iso, name) : nationalBadgeUrl(iso) ?? CAF_LOGO);
