import DATA from "./youtubeVideos.json";
import { clubSlug } from "../../country/data/countryLeagues";

/**
 * Vídeos reales de canales oficiales de YouTube (CAF TV y clubes), generados
 * por `pnpm data:videos` (scripts/videos/1-youtube.mjs). Todos permiten
 * insertarse en otras webs. Aquí se reparten: el resumen de un partido, los
 * vídeos del canal de un club y los de cada competición de la CAF.
 */
export const VIDEO_CHANNELS = DATA.channels;
export const VIDEOS = DATA.videos;
export const VIDEOS_UPDATED = DATA.updated;

export const youtubeEmbed = (id) => `https://www.youtube-nocookie.com/embed/${id}?rel=0`;
export const youtubeThumb = (id) => `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;

/** Nombre de equipo comparable: sin acentos ni sufijos (FC, SC…). */
const key = (name) => clubSlug(name ?? "").replace(/(^|-)(fc|sc|cf|afc|football-club|club)(?=-|$)/g, "").replace(/^-+|-+$/g, "").replace(/--+/g, "-");
/** ¿Es el mismo equipo? Igual o uno contenido en el otro ("Golden Arrows" ⊂ "Lamontville Golden Arrows"). */
export const sameTeam = (a, b) => {
  const x = key(a), y = key(b);
  return Boolean(x && y) && (x === y || `-${x}-`.includes(`-${y}-`) || `-${y}-`.includes(`-${x}-`));
};
const teamNames = (side) => [side?.club, side?.team].filter(Boolean);
const DAY = 86400000;

/**
 * Resumen real de un partido: un vídeo de resumen con los dos equipos (en ese
 * orden), publicado entre el día del partido y diez días después y, si el
 * título trae marcador, con el mismo resultado. El más cercano al partido.
 */
export const videoForMatch = (m) => {
  const t = new Date(m?.date).getTime();
  if (!m || Number.isNaN(t)) return null;
  const fits = (v) => v.highlights && v.home && v.away
    && teamNames(m.home).some((n) => sameTeam(n, v.home))
    && teamNames(m.away).some((n) => sameTeam(n, v.away))
    && (v.hs == null || (v.hs === Number(m.home.score) && v.as === Number(m.away.score)));
  const near = (v) => { const d = new Date(v.published).getTime() - t; return d >= -DAY && d <= 10 * DAY; };
  return VIDEOS.filter((v) => fits(v) && near(v)).sort((a, b) => a.published.localeCompare(b.published))[0] ?? null;
};

/** Vídeos del canal oficial de un club (si lo tiene), del más reciente al más antiguo. */
export const clubVideos = (iso, club) => {
  const ch = Object.entries(VIDEO_CHANNELS).find(([, c]) => c.club && c.club.iso === iso && sameTeam(c.club.name, club))?.[0];
  return ch ? VIDEOS.filter((v) => v.channel === ch) : [];
};

/** Qué títulos de CAF TV son de cada competición (las de selecciones se separan de futsal, playa, sub-X y femenino). */
const OTHER = /futsal|beach|u-?\d{2}|women|wafcon|draw/i;
const COMPETITION_RE = {
  afcon: (s) => /afcon|africa cup of nations/i.test(s) && !/qualif/i.test(s) && !OTHER.test(s),
  "afcon-q": (s) => /afcon|africa cup of nations/i.test(s) && /qualif/i.test(s) && !OTHER.test(s),
  "wc-qualifiers": (s) => /world cup/i.test(s) && /qualif/i.test(s) && !/women/i.test(s),
  chan: (s) => /\bchan\b|african nations championship/i.test(s),
  wafcon: (s) => /wafcon|women'?s africa cup/i.test(s),
  "caf-cl": (s) => /champions league/i.test(s) && !/women/i.test(s),
  "caf-conf": (s) => /confederation cup/i.test(s),
  "caf-wcl": (s) => /women.?s champions league/i.test(s), // CAF TV escribe "Women’s" (apóstrofo tipográfico)
};

/** Vídeos de CAF TV de una competición internacional (`code` de international.js). */
export const competitionVideos = (code) => {
  const test = COMPETITION_RE[code];
  return test ? VIDEOS.filter((v) => v.channel === "caf" && test(v.title)) : [];
};
