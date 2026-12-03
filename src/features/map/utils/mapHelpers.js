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
  // Natural Earth separa Somalilandia (ISO "-99"); en fútbol forma parte de Somalia
  // (la única federación FIFA/CAF), así que se resuelve, colorea y pulsa como Somalia.
  "somaliland": "SO",
};

/**
 * Países rodeados (total o casi totalmente) por otro: cuando su vecino se eleva
 * (hover o selección), el enclave quedaría en el fondo de un pozo, tapado por las
 * paredes del vecino y sin poder pulsarse. Se eleva siempre por encima de ellos.
 */
export const ENCLAVE_HOSTS = {
  LS: ["ZA"],       // Lesoto, dentro de Sudáfrica
  SZ: ["ZA", "MZ"], // Eswatini, entre Sudáfrica y Mozambique
  GM: ["SN"],       // Gambia, dentro de Senegal
};

/** Diferencia de altura (en radios del globo) de un enclave sobre su vecino más alto. */
const ENCLAVE_LIFT = 0.01;

/**
 * Altura de un polígono africano: `altitudeOf(iso)` es la altura propia; un enclave
 * queda siempre `ENCLAVE_LIFT` por encima del más alto entre él y sus vecinos.
 */
export function polygonAltitudeFor(iso, altitudeOf) {
  const own = altitudeOf(iso);
  const hosts = ENCLAVE_HOSTS[iso];
  if (!hosts) return own;
  return Math.max(own, ...hosts.map(altitudeOf)) + ENCLAVE_LIFT;
}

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

const toRad = (deg) => (deg * Math.PI) / 180;

/** Ángulo central (radianes) entre dos puntos { lat, lng } de la esfera. */
export function centralAngle(a, b) {
  const cos = Math.sin(toRad(a.lat)) * Math.sin(toRad(b.lat))
    + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.cos(toRad(b.lng - a.lng));
  return Math.acos(Math.min(1, Math.max(-1, cos)));
}

/** Margen (radianes, ~3°) para ocultar una bandera un poco antes de que cruce el horizonte. */
const HORIZON_MARGIN = 0.05;

/**
 * ¿El punto queda en la cara visible del globo desde el punto de vista `pov`
 * ({ lat, lng, altitude } de react-globe.gl, altitud en radios del globo)?
 * Desde una cámara a distancia R·(1+altitude) del centro, el horizonte está a
 * un ángulo central de acos(1 / (1 + altitude)).
 */
export function isOnVisibleSide(pov, point) {
  if (!pov || !point) return false;
  const horizon = Math.acos(1 / (1 + Math.max(0, pov.altitude)));
  return centralAngle(pov, point) < horizon - HORIZON_MARGIN;
}

/**
 * Altitud de cámara para encuadrar la misma zona en cajas de distinta forma:
 * `base` es la altitud pensada para una caja de proporción `referenceAspect`
 * (ancho/alto); en cajas más estrechas (móvil en vertical) la cámara se aleja
 * en proporción, hasta `max`. En cajas más anchas se mantiene `base`.
 */
export function fitAltitude({ width, height }, { base, referenceAspect, max }) {
  const aspect = width > 0 && height > 0 ? width / height : referenceAspect;
  return Math.min(max, base * Math.max(1, referenceAspect / aspect));
}

/** Islas que se dibujan con la principal: las más lejanas (Aldabra, Rodrigues…) quedarían como puntos sueltos. */
const ISLAND_GROUP_RADIUS_DEG = 2.5;
/* Seychelles: solo Mahé; Santo Tomé y Príncipe: solo São Tomé. Las
   demás islas están lejos y harían de la principal un punto. */
const ISLAND_GROUP_RADIUS_BY_ISO = { SC: 0.15, ST: 0.6 };
/** Islotes por debajo de este tamaño (px) no se dibujan: serían motas. */
const MIN_ISLET_PX = 3;

/**
 * Silueta ampliada de un estado insular para el marcador del mapa. A la escala
 * del continente las islas miden unos píxeles y su bandera no se ve: al pasar el
 * ratón se muestra su forma, a `size` px, con la bandera como los demás países.
 * Proyección equirectangular corregida por la latitud.
 *
 * Devuelve { paths, width, height } (un atributo `d` de <path> SVG por isla, para
 * pintar la bandera entera en cada una) o null.
 */
export function islandShapePath(geometry, size = 96, iso = null) {
  if (!geometry) return null;
  const polys = geometry.type === "Polygon" ? [geometry.coordinates]
    : geometry.type === "MultiPolygon" ? geometry.coordinates : [];
  if (!polys.length) return null;
  const radius = ISLAND_GROUP_RADIUS_BY_ISO[iso] ?? ISLAND_GROUP_RADIUS_DEG;
  // Isla principal (la de más vértices) y las cercanas.
  const main = polys.reduce((a, b) => (b[0].length > a[0].length ? b : a));
  const [mx, my] = main[0][0];
  const k = Math.cos((my * Math.PI) / 180);
  const group = polys
    .filter((p) => Math.abs(p[0][0][0] - mx) <= radius && Math.abs(p[0][0][1] - my) <= radius)
    .map((p) => p.map((ring) => ring.map(([lng, lat]) => [lng * k, -lat])));
  const pts = group.flat(2);
  const minX = Math.min(...pts.map((p) => p[0])), maxX = Math.max(...pts.map((p) => p[0]));
  const minY = Math.min(...pts.map((p) => p[1])), maxY = Math.max(...pts.map((p) => p[1]));
  const scale = size / (Math.max(maxX - minX, maxY - minY) || 1);
  const r = (n) => Math.round(n * 10) / 10;
  const paths = group
    .filter((p) => {
      const xs = p[0].map((q) => q[0]), ys = p[0].map((q) => q[1]);
      return p === group[0] || p[0].length === main[0].length
        || Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) * scale >= MIN_ISLET_PX;
    })
    .map((p) => p.map((ring) => `M${ring.map(([x, y]) => `${r((x - minX) * scale)},${r((y - minY) * scale)}`).join("L")}Z`).join(""));
  return { paths, width: Math.max(1, Math.ceil((maxX - minX) * scale)), height: Math.max(1, Math.ceil((maxY - minY) * scale)) };
}
