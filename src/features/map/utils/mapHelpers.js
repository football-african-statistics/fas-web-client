/**
 * Helpers puros (sin React) para resolver un polígono del GeoJSON mundial a un
 * país africano de nuestro dataset. Se resuelve por **código ISO alpha-2**
 * (robusto), con un respaldo por nombre para los pocos polígonos cuyo `ISO_A2`
 * llega como "-99" en Natural Earth.
 *
 * Están aislados aquí para poder testearlos sin montar el globo WebGL.
 */

/** Respaldo nombre→ISO para polígonos con `ISO_A2` ausente o "-99". */
const NAME_TO_ISO = {
  "democratic republic of the congo": "CD",
  "dem. rep. congo": "CD",
  "republic of congo": "CG",
  "congo": "CG",
  "côte d'ivoire": "CI",
  "cote d'ivoire": "CI",
  "ivory coast": "CI",
  "central african republic": "CF",
  "central african rep.": "CF",
  "swaziland": "SZ",
  "eswatini": "SZ",
  "south sudan": "SS",
  "s. sudan": "SS",
  "guinea-bissau": "GW",
  "guinea bissau": "GW",
  "equatorial guinea": "GQ",
  "eq. guinea": "GQ",
  "united republic of tanzania": "TZ",
  "tanzania": "TZ",
  "the gambia": "GM",
  "gambia": "GM",
  "cape verde": "CV",
  "cabo verde": "CV",
  "são tomé and príncipe": "ST",
  "sao tome and principe": "ST",
  "são tomé and principe": "ST",
};

/** ¿El polígono pertenece al continente africano? */
export function isAfricanFeature(properties = {}) {
  const continent = properties.CONTINENT || properties.continent || properties.REGION_UN;
  return continent === "Africa";
}

/**
 * Extrae el código ISO alpha-2 (MAYÚSCULA) de las propiedades de un polígono
 * de Natural Earth. Devuelve null si no se puede determinar.
 */
export function isoFromProperties(properties = {}) {
  const raw =
    properties.ISO_A2 ||
    properties.ISO_A2_EH ||
    properties.iso_a2 ||
    properties.WB_A2 ||
    "";
  const iso = String(raw).trim().toUpperCase();
  if (iso && iso !== "-99" && iso.length === 2) return iso;

  const name = (properties.NAME || properties.ADMIN || properties.name || properties.SOVEREIGNT || "")
    .toString()
    .trim()
    .toLowerCase();
  return NAME_TO_ISO[name] || null;
}

/**
 * Resuelve un polígono a los datos de país del `lookup` (índice por ISO).
 * Devuelve null si el polígono no es africano o no está en el dataset.
 */
export function resolveCountry(properties, lookup = {}) {
  if (!isAfricanFeature(properties)) return null;
  const iso = isoFromProperties(properties);
  return iso ? lookup[iso] || null : null;
}
