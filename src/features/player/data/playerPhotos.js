import PHOTOS from "./playerPhotos.json";
import { clubSlug } from "../../country/data/countryLeagues";
import { getApiCountry } from "../../apiData/data/apiRegistry.js";

/**
 * Fotos libres (Wikimedia Commons) de los jugadores de liga con artículo en
 * Wikipedia (`pnpm data:player-photos`): ficheros en
 * public/players/<iso>/<club>/<jugador>.jpg y metadatos ({ file, license,
 * artist, source }) en playerPhotos.json. null si el jugador no tiene foto.
 */
export const playerPhotoOf = (iso, club, name) => (iso && club && name ? PHOTOS[String(iso).toUpperCase()]?.[clubSlug(club)]?.[clubSlug(name)] ?? null : null);

export const playerPhotoUrl = (iso, club, name) => {
  if (playerPhotoOf(iso, club, name)) return `${import.meta.env.BASE_URL}players/${String(iso).toLowerCase()}/${clubSlug(club)}/${clubSlug(name)}.jpg`;
  // Jugador de la API con foto propia (`imageUrl`).
  return (iso && club && name ? getApiCountry(iso)?.players?.[clubSlug(club)]?.[clubSlug(name)]?.imageUrl : null) ?? null;
};

/** Mención que exige la licencia de la foto ("Foto: autor · licencia"), o null. */
export const playerPhotoCredit = (iso, club, name) => {
  const p = playerPhotoOf(iso, club, name);
  return p ? [p.artist, p.license].filter(Boolean).join(" · ") || null : null;
};


let byName = null;
/**
 * Foto de un jugador solo por su nombre (p. ej. un convocado de una selección
 * que juega en un club de liga africana): { url, credit } o null.
 */
export const playerPhotoByName = (name) => {
  if (!byName) {
    byName = new Map();
    for (const [iso, clubs] of Object.entries(PHOTOS)) {
      for (const [club, players] of Object.entries(clubs)) {
        for (const [pl, meta] of Object.entries(players)) {
          if (!byName.has(pl)) byName.set(pl, { url: `${import.meta.env.BASE_URL}players/${iso.toLowerCase()}/${club}/${pl}.jpg`, credit: [meta.artist, meta.license].filter(Boolean).join(" · ") || null });
        }
      }
    }
  }
  return name ? byName.get(clubSlug(name)) ?? null : null;
};
