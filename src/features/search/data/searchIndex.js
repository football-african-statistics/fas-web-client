import COACHES from "../../coaching/data/clubCoaches.json";
import FIFA_REFEREES from "../../directories/data/fifaReferees.json";
import { COUNTRY_LEAGUES, leaguesFor, clubSlug, leagueLabel } from "../../country/data/countryLeagues";
import { AFRICA_COUNTRIES } from "../../map/data/africaCountries";
import { coachPath } from "../../coaching/data/coachProfile";
import { displayName, refereePath } from "../../directories/data/refereeProfile";
import { nationalityName } from "../../../lib/nationality";

/*
 * Índice de la búsqueda global con los mismos registros que se ven navegando:
 * jugadores (plantillas de las ligas, incluidos los de la API, y convocados que
 * juegan fuera; useValuedPlayers), clubes, ligas, países, entrenadores y árbitros
 * FIFA. Cada resultado enlaza a la misma ficha a la que se llega desde el club, la
 * liga o el país. Antes la búsqueda solo consultaba la API (datos de prueba), así
 * que no encontraba, p. ej., a Solomon Agbasi aunque su ficha existiera.
 */

/** Texto sin tildes, en minúscula y con espacios simples ("Côte d'Ivoire" → "cote d'ivoire"). */
export const fold = (s) => String(s ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/\s+/g, " ").trim();

/**
 * Puntuación de un texto para la búsqueda (0 = no coincide): todas las palabras
 * buscadas han de aparecer; nombre exacto > empieza por > contiene.
 */
export const matchScore = (text, term) => {
  const t = fold(text);
  const q = fold(term);
  if (!q || !t) return 0;
  if (t === q) return 4;
  if (!q.split(" ").every((w) => t.includes(w))) return 0;
  if (t.startsWith(q)) return 3;
  return t.includes(q) ? 2 : 1;
};

const countryPath = (iso) => `/country/${AFRICA_COUNTRIES[iso]?.slug}`;

/**
 * Registros sin jugadores (países, ligas, clubes, entrenadores, árbitros):
 * [{ type, key, text, sub, to }]. `lang` traduce los nombres de país.
 */
export const staticEntries = (lang = "en", t = (k, d) => d) => {
  const out = [];
  for (const iso of Object.keys(COUNTRY_LEAGUES)) {
    const country = nationalityName(iso, lang) || AFRICA_COUNTRIES[iso]?.name || iso;
    out.push({ type: "countries", key: `country|${iso}`, text: country, alt: AFRICA_COUNTRIES[iso]?.name, sub: iso, to: countryPath(iso) });
    const seen = new Set();
    for (const league of leaguesFor(iso)?.leagues ?? []) {
      const name = leagueLabel(league, t);
      out.push({ type: "competitions", key: `league|${iso}|${league.id}`, text: name, sub: country, to: `${countryPath(iso)}/league/${league.id}` });
      for (const [club] of league.teams) {
        const slug = clubSlug(club);
        if (seen.has(slug)) continue;
        seen.add(slug);
        out.push({ type: "teams", key: `club|${iso}|${slug}`, text: club, sub: `${name} · ${country}`, to: `${countryPath(iso)}/club/${slug}` });
      }
    }
    for (const [slug, rec] of Object.entries(COACHES[iso] ?? {})) {
      if (!rec?.name || !seen.has(slug)) continue;
      const club = leaguesFor(iso)?.leagues.flatMap((l) => l.teams.map(([n]) => n)).find((n) => clubSlug(n) === slug) ?? slug;
      out.push({ type: "coaches", key: `coach|${iso}|${slug}`, text: rec.name, sub: `${club} · ${country}`, to: coachPath(iso, club) });
    }
    for (const [name] of FIFA_REFEREES[iso]?.officials ?? []) {
      out.push({ type: "referees", key: `ref|${iso}|${name}`, text: displayName(name), alt: name, sub: country, to: refereePath(iso, name) });
    }
  }
  return out;
};

/** Jugadores de useValuedPlayers como entradas del índice. */
export const playerEntries = (players = [], lang = "en") => players.map((p) => ({
  type: "players",
  key: `player|${p.key}`,
  text: p.name,
  sub: [p.club, p.clubIso ? nationalityName(p.clubIso, lang) : null].filter(Boolean).join(" · "),
  to: p.path,
}));

/** Busca en el índice: los mejores primero, como mucho `limit` por tipo. */
export const searchEntries = (entries, term, { limit = 20 } = {}) => {
  const byType = new Map();
  for (const e of entries) {
    const score = Math.max(matchScore(e.text, term), e.alt ? matchScore(e.alt, term) : 0);
    if (!score) continue;
    if (!byType.has(e.type)) byType.set(e.type, []);
    byType.get(e.type).push({ ...e, score });
  }
  for (const [type, list] of byType) {
    list.sort((a, b) => b.score - a.score || a.text.localeCompare(b.text));
    byType.set(type, { items: list.slice(0, limit), total: list.length });
  }
  return byType;
};
