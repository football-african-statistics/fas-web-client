import CRESTS from "./clubCrests.json";
import { clubSlug } from "./countryLeagues";

/**
 * Escudos de los clubes de las ligas nacionales (`pnpm data:crests`): ficheros
 * en public/crests/<iso>/<club>.png y metadatos ({ file, license, source }) en
 * clubCrests.json para la atribución.
 */
/** "Al Ahly Women" → "Al Ahly": la sección femenina usa el escudo de su club. */
const baseOf = (name) => String(name).replace(/\s+(Women|Ladies|Queens|Féminines?|Feminino|WFC|LFC)$/i, "");
const keyOf = (iso, name) => {
  const all = CRESTS[String(iso).toUpperCase()] ?? {};
  return all[clubSlug(name)] ? clubSlug(name) : all[clubSlug(baseOf(name))] ? clubSlug(baseOf(name)) : null;
};
export const crestOf = (iso, name) => (iso && name && keyOf(iso, name) ? CRESTS[String(iso).toUpperCase()][keyOf(iso, name)] : null);

/** URL pública del escudo (exista o no). */
export const crestUrl = (iso, name) => `${import.meta.env.BASE_URL}crests/${String(iso).toLowerCase()}/${keyOf(iso, name) ?? clubSlug(name)}.png`;
