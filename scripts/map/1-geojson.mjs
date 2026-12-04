/**
 * Genera public/geo/countries.geojson, las fronteras que dibuja el globo de la portada.
 *
 * El GeoJSON mundial 1:110m que se usaba no trae los estados insulares africanos
 * (Cabo Verde, Comoras, Mauricio, Seychelles, Santo Tomé y Príncipe), así que en el
 * globo solo eran un punto. Aquí se combinan tres escalas de Natural Earth:
 *   - África continental: 1:50m (más detalle para Lesoto, Eswatini, Gambia…).
 *   - Estados insulares africanos: 1:10m (en 1:50m Seychelles es una sola isla).
 *   - Resto del mundo: 1:110m (solo es fondo; así el archivo sigue siendo ligero).
 * Se conservan solo las propiedades que lee el mapa y se redondean las coordenadas.
 *
 * Uso: node scripts/map/1-geojson.mjs
 */
import fs from "node:fs";
import path from "node:path";

const NE = "https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson";
const OUT = path.resolve("public/geo/countries.geojson");

/** Estados insulares africanos que se toman de la escala 1:10m. */
const ISLANDS = new Set(["CV", "KM", "MU", "SC", "ST"]);
/** Mauricio y Seychelles vienen en Natural Earth con CONTINENT "Seven seas (open ocean)". */
const isAfrican = (p) => p.CONTINENT === "Africa" || ISLANDS.has(p.ISO_A2);

const load = async (scale) => {
  const res = await fetch(`${NE}/ne_${scale}_admin_0_countries.geojson`);
  if (!res.ok) throw new Error(`ne_${scale}: HTTP ${res.status}`);
  return (await res.json()).features;
};

const round = (c) => (typeof c[0] === "number" ? c.map((n) => Math.round(n * 1000) / 1000) : c.map(round));

const slim = (f) => {
  const p = f.properties;
  return {
    type: "Feature",
    properties: {
      NAME: p.NAME,
      ADMIN: p.ADMIN,
      ISO_A2: p.ISO_A2,
      ISO_A2_EH: p.ISO_A2_EH,
      CONTINENT: isAfrican(p) ? "Africa" : p.CONTINENT,
    },
    geometry: { type: f.geometry.type, coordinates: round(f.geometry.coordinates) },
  };
};

const [ne110, ne50, ne10] = await Promise.all([load("110m"), load("50m"), load("10m")]);

const features = [
  ...ne110.filter((f) => !isAfrican(f.properties)),
  ...ne50.filter((f) => isAfrican(f.properties) && !ISLANDS.has(f.properties.ISO_A2)),
  ...ne10.filter((f) => ISLANDS.has(f.properties.ISO_A2)),
].map(slim);

fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, JSON.stringify({ type: "FeatureCollection", features }));
const african = features.filter((f) => f.properties.CONTINENT === "Africa");
console.log(`${features.length} países (${african.length} africanos) → ${OUT} (${Math.round(fs.statSync(OUT).size / 1024)} KB)`);
