import { AFRICA_COUNTRIES } from "../../map/data/africaCountries";
import { clubSlug } from "../../country/data/countryLeagues";
import { apiMatchId } from "./convert";

/**
 * Página de una selección de la API (`/national-teams/:iso`, `?gender=women`
 * si es femenina), emparejando su nombre con el del país. null si no casa.
 */
export const nationalTeamPath = (team) => {
  const name = String(team?.name ?? "").toLowerCase().replace(/\s+(women|w)$/i, "").trim();
  const country = Object.values(AFRICA_COUNTRIES).find((c) => c.name.toLowerCase() === name);
  if (!country) return null;
  return `/national-teams/${country.iso}${team.teamGender === "FEMININE" ? "?gender=women" : ""}`;
};

/**
 * Ruta del menú principal (`/country/…`) de una entidad de la API encontrada
 * con `findApiEntity`: { iso, ref } (ver `ids` en convert.js). null si el país
 * no tiene slug.
 */
export const pathForApiEntity = (kind, { iso, ref }, id) => {
  const slug = AFRICA_COUNTRIES[String(iso).toUpperCase()]?.slug;
  if (!slug || !ref) return null;
  const base = `/country/${slug}`;
  switch (kind) {
    case "team": return `${base}/club/${clubSlug(ref.club)}`;
    case "player": return `${base}/club/${clubSlug(ref.club)}/player/${clubSlug(ref.name)}`;
    case "competition": return `${base}/league/${ref}`;
    case "match": return `${base}/club/${clubSlug(ref.club)}/match/${apiMatchId(id)}`;
    case "coach": return `/coaches/${String(iso).toLowerCase()}/${clubSlug(ref.club)}`;
    default: return null;
  }
};
