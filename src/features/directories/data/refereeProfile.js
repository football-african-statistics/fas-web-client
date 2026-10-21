import FIFA_REFEREES from "./fifaReferees.json";
import { COUNTRY_LEAGUES } from "../../country/data/countryLeagues";
import { rngOf } from "../../country/data/clubMatches";
import { buildPerf } from "../../../lib/profilePerf";

/*
 * Ficha de un oficial de la lista FIFA (data/fifaReferees.json: nombre,
 * funciones, año de internacionalidad y sexo, reales). El resto (nacimiento,
 * categoría, estadísticas de la temporada, competiciones y últimos partidos
 * dirigidos) se genera de forma determinista por oficial: no se repite entre
 * oficiales y cuadra con sus datos reales (edad al ser internacional,
 * funciones, sexo). Los campos generados se listan en `mock`.
 */

export const refSlug = (name) => name.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/** "ABDULLAHI Abubakar" → "Abubakar Abdullahi". */
export const displayName = (full) => {
  const words = full.split(" ");
  const last = words.filter((w) => w === w.toUpperCase() && /\p{L}/u.test(w));
  const first = words.filter((w) => !last.includes(w));
  return [...first, ...last.map((w) => w.charAt(0) + w.slice(1).toLowerCase())].join(" ");
};

const wordsOf = (name) => refSlug(String(name)).split("-").filter(Boolean);
const FIFA_NAMES = Object.values(FIFA_REFEREES).flatMap((c) => c.officials.map(([name]) => wordsOf(name)));

/**
 * ¿Está en la lista FIFA (de cualquier federación)? Cada palabra del nombre ha
 * de coincidir con una del nombre FIFA, o ser su comienzo ("Bamlak" →
 * "WEYESA Bamlaku Tessema"); hacen falta al menos dos palabras.
 */
export const isFifaReferee = (name) => {
  const w = wordsOf(name);
  return w.length >= 2 && FIFA_NAMES.some((f) => w.every((x) => f.some((y) => y === x || (x.length >= 4 && y.startsWith(x)))));
};

export const refereePath = (iso, name) => `/referees/fifa/${String(iso).toLowerCase()}/${refSlug(name)}`;

/** Oficial de la lista FIFA por país y slug, o null. */
export const findFifaReferee = (iso, slug) => {
  const o = FIFA_REFEREES[String(iso).toUpperCase()]?.officials.find(([name]) => refSlug(name) === slug);
  return o ? { name: o[0], roles: o[1], since: o[2], gender: o[3] } : null;
};

const COMPETITIONS = {
  referee: ["CAF Champions League", "CAF Confederation Cup", "Africa Cup of Nations qualifiers", "FIFA World Cup qualifiers (CAF)", "CAF Super Cup", "African Nations Championship", "U-20 Africa Cup of Nations", "U-17 Africa Cup of Nations"],
  refereeF: ["Women's Africa Cup of Nations", "CAF Women's Champions League", "WAFCON qualifiers", "FIFA Women's World Cup qualifiers (CAF)", "U-20 Women's World Cup qualifiers"],
  assistant: ["CAF Champions League", "CAF Confederation Cup", "Africa Cup of Nations qualifiers", "FIFA World Cup qualifiers (CAF)", "African Nations Championship", "U-20 Africa Cup of Nations"],
  vmo: ["CAF Champions League (VAR)", "Africa Cup of Nations (VAR)", "CAF Confederation Cup (VAR)", "FIFA World Cup qualifiers (VAR)"],
  futsal: ["Futsal Africa Cup of Nations", "Futsal AFCON qualifiers", "National futsal league"],
  beach: ["Beach Soccer Africa Cup of Nations", "Beach Soccer AFCON qualifiers", "National beach soccer league"],
};
const PROFESSIONS = ["teacher", "civil servant", "police officer", "engineer", "accountant", "nurse", "banker", "soldier", "physical education teacher", "lawyer", "customs officer", "student"];

/**
 * Ficha completa: { name, display, roles, since, gender, born, age, category,
 * profession, season: { matches, yellow, red, penalties }, competitions[],
 * recent: [{ date, home, away, hs, as, yellow, red }], mock[] }.
 */
export const refereeProfile = (iso, ref, now = new Date("2026-10-04")) => {
  const r = rngOf(`ref:${iso}:${ref.name}`);
  const int = (lo, hi) => lo + Math.floor(r() * (hi - lo + 1));
  const shuffle = (arr) => {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  };
  const main = ref.roles[0] ?? "referee";
  const since = ref.since ?? now.getFullYear() - int(1, 8);
  // internacional entre los 25 y los 33 años
  const born = since - int(25, 33);
  const age = now.getFullYear() - born;
  const years = now.getFullYear() - since;
  const category = main === "referee" || main === "assistant"
    ? (years >= 10 ? "CAF Elite A" : years >= 5 ? "CAF Elite B" : "FIFA")
    : main === "vmo" ? "FIFA VMO" : "FIFA";
  const d1 = COUNTRY_LEAGUES[String(iso).toUpperCase()]?.leagues.find((l) => l.teams.length);
  const pool = COMPETITIONS[main === "referee" && ref.gender === "F" ? "refereeF" : main] ?? COMPETITIONS.referee;
  const competitions = [
    ...(d1 && !["futsal", "beach"].includes(main) ? [d1.name] : []),
    ...shuffle(pool).slice(0, Math.min(pool.length, 1 + Math.min(4, Math.floor(years / 2) + int(0, 1)))),
  ];
  const matches = int(main === "vmo" ? 6 : 10, main === "vmo" ? 18 : 28);
  const season = {
    matches,
    yellow: main === "referee" ? Math.round((3 + r() * 2.6) * matches) : null,
    red: main === "referee" ? int(0, Math.max(1, Math.round(matches / 6))) : null,
    penalties: main === "referee" ? int(1, Math.max(2, Math.round(matches / 3))) : null,
  };
  // Últimos partidos dirigidos: cruces de la liga del país, sin repetir.
  const teams = shuffle(d1?.teams.map(([n]) => n) ?? []);
  const recent = [];
  if (!["futsal", "beach"].includes(main)) {
    for (let i = 0; i + 1 < teams.length && recent.length < 5; i += 2) {
      const date = new Date(now.getTime() - (recent.length * 7 + int(5, 10)) * 864e5);
      recent.push({
        date: date.toISOString().slice(0, 10), home: teams[i], away: teams[i + 1], hs: int(0, 3), as: int(0, 2),
        yellow: main === "referee" ? int(1, 7) : null, red: main === "referee" && r() < 0.15 ? 1 : 0,
      });
    }
  }
  return {
    ...ref,
    display: displayName(ref.name),
    born, age, category,
    profession: PROFESSIONS[int(0, PROFESSIONS.length - 1)],
    season, competitions, recent, league: d1 ?? null,
    mock: ["born", "category", "profession", "season", "competitions", "recent"],
  };
};

/**
 * Perfil de un oficial frente a los oficiales africanos de su misma función
 * principal (lib/profilePerf): años de internacional, partidos, competiciones
 * y, para los árbitros, tarjetas y penaltis por partido (menos es mejor).
 */
export const refereePerformance = (iso, ref) => {
  const main = ref.roles[0] ?? "referee";
  const all = Object.entries(FIFA_REFEREES).flatMap(([code, v]) => v.officials
    .filter(([, roles]) => (roles[0] ?? "referee") === main)
    .map(([name, roles, since, gender]) => ({ code, p: refereeProfile(code, { name, roles, since, gender }) })));
  const me = all.find((x) => x.code === String(iso).toUpperCase() && x.p.name === ref.name);
  if (!me) return null;
  const per = (k) => (x) => (x.p.season[k] == null ? null : x.p.season[k] / x.p.season.matches);
  return buildPerf(all, me, [
    { key: "years", better: "high", of: (x) => (x.p.since ? 2026 - x.p.since : null) },
    { key: "matches", better: "high", of: (x) => x.p.season.matches },
    { key: "competitions", better: "high", of: (x) => x.p.competitions.length },
    { key: "yellowPerMatch", better: "low", of: per("yellow") },
    { key: "redPerMatch", better: "low", of: per("red") },
    { key: "penaltiesPerMatch", better: "low", of: per("penalties") },
  ]);
};
