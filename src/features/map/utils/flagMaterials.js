/**
 * Materiales three.js con la bandera de un país, para pintarla sobre la "tapa"
 * de su polígono en el globo al hacer hover.
 *
 * La geometría de polígonos de three-globe asigna a la tapa coordenadas UV a
 * partir del rectángulo lng/lat de cada polígono (u: oeste→este, v: sur→norte),
 * así que la textura cubre el país completo, recortada por su forma.
 *
 * Se crea un material por país (perezoso) y se reutiliza; la imagen es la
 * versión de 320 px de /public/flags/320 para que no se vea borrosa de cerca.
 */
import { DoubleSide, MeshBasicMaterial, SRGBColorSpace, TextureLoader } from "three";

const cache = new Map();
let loader;

/** URL de la bandera en alta resolución (textura del país). */
export const flagTextureUrl = (iso) => `${import.meta.env.BASE_URL}flags/320/${String(iso).toLowerCase()}.png`;

/** Material con la bandera del país `iso` (ISO alpha-2), cacheado. */
export function flagMaterial(iso) {
  const key = String(iso).toUpperCase();
  if (!cache.has(key)) {
    loader ??= new TextureLoader();
    const texture = loader.load(flagTextureUrl(key));
    texture.colorSpace = SRGBColorSpace;
    texture.anisotropy = 4;
    cache.set(key, new MeshBasicMaterial({ map: texture, side: DoubleSide }));
  }
  return cache.get(key);
}
