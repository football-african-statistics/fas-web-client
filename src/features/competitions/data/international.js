import RAW from "./international.json" with { type: "json" };
import { AFRICA_COUNTRIES } from "../../map/data/africaCountries.js";
import { clubSlug } from "../../country/data/countryLeagues.js";
import { nationalityName } from "../../../lib/nationality.js";

/*
 * Competiciones internacionales africanas con datos reales de ESPN
 * (`pnpm data:international`): selecciones y clubes. La CAF Women's Champions
 * League (`caf-wcl`) sale de Wikipedia (ESPN no la tiene). Aquí se ordenan por
 * edición (temporada), con sus grupos, rondas, eliminatorias y campeón, y cada
 * equipo se enlaza con su ficha en FAS (selección o club de una liga).
 */

export const NATIONAL_CODES = ["afcon", "afcon-q", "wc-qualifiers", "chan", "wafcon"];
export const CLUB_CODES = ["caf-cl", "caf-conf", "caf-wcl"];
/** Competiciones de clubes por categoría (2026-10-20): masculina y femenina. */
export const CLUB_GROUPS = [
  { id: "men", codes: ["caf-cl", "caf-conf"] },
  { id: "women", codes: ["caf-wcl"] },
];
/** Competiciones de selecciones por tipo (2026-10-20): torneos finales, eliminatorias y femenino. */
export const NATIONAL_GROUPS = [
  { id: "finals", codes: ["afcon", "chan"] },
  { id: "qualifiers", codes: ["afcon-q", "wc-qualifiers"] },
  { id: "women", codes: ["wafcon"] },
];
export const INTL_CODES = [...NATIONAL_CODES, ...CLUB_CODES];

/** Nombre corto para mosaicos y cabeceras. */
export const SHORT_NAME = {
  afcon: "AFCON", "afcon-q": "AFCON Qualifiers", "wc-qualifiers": "World Cup Qualifiers", chan: "CHAN",
  wafcon: "WAFCON", "caf-cl": "CAF Champions League", "caf-conf": "CAF Confederation Cup", "caf-wcl": "CAF Women's Champions League",
};
export const ORGANIZER = { "wc-qualifiers": "FIFA · CAF" };

/** Orden de las rondas dentro de una edición. */
const ROUND_ORDER = [
  "preliminary-round", "first-preliminary-round", "second-preliminary-round", "group-stage", "round-of-16",
  "quarterfinals", "semifinals", "inter-confederation-play-in", "playoff-semifinals", "playoff-final",
  "3rd-place-match", "third-place-match", "finals", "final",
];
/** Rondas a eliminatoria (cuadro). */
const KNOCKOUT = new Set(["round-of-16", "quarterfinals", "semifinals", "3rd-place-match", "third-place-match", "finals", "final", "playoff-semifinals", "playoff-final"]);
const roundRank = (r) => { const i = ROUND_ORDER.indexOf(r); return i < 0 ? 50 : i; };
export const isKnockoutRound = (r) => KNOCKOUT.has(r);
/** Clave i18n de la ronda ("3rd-place-match" y "third-place-match" son la misma). */
export const roundKey = (r) => (r === "third-place-match" ? "3rd-place-match" : r === "finals" ? "final" : r ?? "other");

/** "2026 FIFA World Cup: CAF Qualifying - Group A" → "Group A". */
const groupName = (name) => String(name).match(/Group\s+\S+$/i)?.[0] ?? String(name);

/** Clave estable de un equipo en la competición. */
export const teamKey = (t) => t.iso ?? (t.club ? `${t.clubIso}:${t.club}` : `espn:${t.id}`);

/** Ruta de la ficha del equipo en FAS (selección o club), o null si no está en nuestros datos. */
export const teamPath = (t, gender = "men") => {
  if (t.iso && AFRICA_COUNTRIES[t.iso]) return `/national-teams/${t.iso}${gender === "women" ? "?gender=women" : ""}`;
  const c = t.club && AFRICA_COUNTRIES[t.clubIso];
  return c ? `/country/${c.slug}/club/${clubSlug(t.club)}` : null;
};

/** Nombre a mostrar: el de nuestro club cuando está enlazado (así coincide con su ficha). */
export const teamName = (t) => t.club ?? t.name;
/** Nombre en el idioma de la web: las selecciones, traducidas ("Morocco" → "Marruecos"). */
export const teamLabel = (t, lang = "en") => (t.iso ? nationalityName(t.iso, lang) ?? t.name : teamName(t));

const played = (m) => m.status === "FT" && m.home.score != null && m.away.score != null;

/**
 * Quita los partidos aplazados que ya se jugaron con otra fecha (ESPN deja
 * los dos): mismo cruce y ronda, uno terminado y otro aplazado o cancelado.
 */
const dedupe = (matches) => {
  const done = new Set(matches.filter(played).map((m) => `${m.season}|${m.round}|${teamKey(m.home)}|${teamKey(m.away)}`));
  return matches.filter((m) => played(m) || !["PST", "CANC"].includes(m.status) || !done.has(`${m.season}|${m.round}|${teamKey(m.home)}|${teamKey(m.away)}`));
};

/** Clasificación de un grupo a partir de sus partidos (ediciones sin tabla de ESPN). */
const tableFrom = (matches) => {
  const rows = new Map();
  const row = (t) => {
    const k = teamKey(t);
    if (!rows.has(k)) rows.set(k, { ...t, score: undefined, pens: undefined, pld: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, gd: 0, pts: 0 });
    return rows.get(k);
  };
  for (const m of matches) {
    const h = row(m.home); const a = row(m.away);
    if (!played(m)) continue;
    for (const [x, gf, ga] of [[h, m.home.score, m.away.score], [a, m.away.score, m.home.score]]) {
      x.pld++; x.gf += gf; x.ga += ga; x.gd = x.gf - x.ga;
      if (gf > ga) { x.w++; x.pts += 3; } else if (gf === ga) { x.d++; x.pts += 1; } else x.l++;
    }
  }
  return [...rows.values()].sort((x, y) => y.pts - x.pts || y.gd - x.gd || y.gf - x.gf || teamName(x).localeCompare(teamName(y)))
    .map(({ score, pens, ...r }, i) => { void score; void pens; return { ...r, rank: i + 1 }; });
};

/** Grupos de la fase de grupos: equipos conectados por sus partidos. */
const groupsFrom = (matches) => {
  const parent = new Map();
  const find = (k) => { while (parent.get(k) !== k) k = parent.get(k); return k; };
  for (const m of matches) {
    for (const t of [m.home, m.away]) if (!parent.has(teamKey(t))) parent.set(teamKey(t), teamKey(t));
    const a = find(teamKey(m.home)); const b = find(teamKey(m.away));
    if (a !== b) parent.set(b, a);
  }
  const by = new Map();
  for (const m of matches) {
    const g = find(teamKey(m.home));
    if (!by.has(g)) by.set(g, []);
    by.get(g).push(m);
  }
  return [...by.values()].map((ms) => tableFrom(ms)).sort((x, y) => teamName(x[0]).localeCompare(teamName(y[0])))
    .map((rows, i) => ({ name: `Group ${String.fromCharCode(65 + i)}`, rows }));
};

/**
 * Cruces de una ronda a eliminatoria: un partido o ida y vuelta, con el
 * global, los penaltis y el ganador (null si no se ha decidido).
 */
const tiesOf = (matches) => {
  const by = new Map();
  for (const m of matches) {
    const k = [teamKey(m.home), teamKey(m.away)].sort().join("|");
    if (!by.has(k)) by.set(k, []);
    by.get(k).push(m);
  }
  return [...by.values()].map((legs) => {
    const [a, b] = [legs[0].home, legs[0].away];
    const goals = (t) => legs.reduce((s, m) => s + (teamKey(m.home) === teamKey(t) ? m.home.score : m.away.score), 0);
    const last = legs.at(-1);
    const pens = (t) => (teamKey(last.home) === teamKey(t) ? last.home.pens : last.away.pens);
    const done = legs.every(played);
    const ga = done ? goals(a) : null; const gb = done ? goals(b) : null;
    let winner = null;
    if (done) {
      if (ga !== gb) winner = ga > gb ? a : b;
      else if (pens(a) != null && pens(b) != null && pens(a) !== pens(b)) winner = pens(a) > pens(b) ? a : b;
    }
    return { a, b, legs, ga, gb, pa: pens(a) ?? null, pb: pens(b) ?? null, winner, loser: winner ? (winner === a ? b : a) : null, date: legs[0].date };
  }).sort((x, y) => x.date.localeCompare(y.date));
};

/** Etiqueta de una edición: "2025" (selecciones y torneos de un año, `seasonLabel: "year"`) o "2025-26" (clubes). */
const editionLabel = (comp, season) => {
  if (comp.seasonLabel === "year") return String(season);
  if (comp.kind === "club") return `${season}-${String((season + 1) % 100).padStart(2, "0")}`;
  // Selecciones: el año del nombre de ESPN ("2027 Africa Cup of Nations Qualifying").
  return season === comp.seasonYear ? (String(comp.edition).match(/\b(19|20)\d\d\b/)?.[0] ?? String(season)) : String(season);
};

const build = (code) => {
  const comp = RAW[code];
  if (!comp) return null;
  const matches = dedupe(comp.matches);
  const seasons = [...new Set(matches.map((m) => m.season))].sort((a, b) => b - a);
  const editions = seasons.map((season) => {
    const ms = matches.filter((m) => m.season === season);
    const rounds = [...new Set(ms.map((m) => m.round))].sort((a, b) => roundRank(a) - roundRank(b))
      .map((id) => ({ id, key: roundKey(id), knockout: isKnockoutRound(id), matches: ms.filter((m) => m.round === id) }));
    const groupMs = ms.filter((m) => m.round === "group-stage");
    const groupTeams = new Set(groupMs.flatMap((m) => [teamKey(m.home), teamKey(m.away)]));
    // Tabla de ESPN si es de esta edición (todos sus equipos jugaron la fase de grupos); si no, calculada.
    const espn = comp.groups.filter((g) => g.rows.every((r) => groupTeams.has(teamKey(r))));
    const groups = groupMs.length
      ? (espn.length ? espn.map((g) => ({ name: groupName(g.name), rows: g.rows })) : groupsFrom(groupMs))
      : [];
    const knockout = rounds.filter((r) => r.knockout).map((r) => ({ ...r, ties: tiesOf(r.matches) }));
    const final = knockout.find((r) => r.key === "final" && r.id !== "playoff-final")?.ties[0] ?? null;
    const teams = new Map();
    for (const m of ms) for (const t of [m.home, m.away]) if (!teams.has(teamKey(t))) teams.set(teamKey(t), t);
    // Ronda más lejana a la que llegó cada equipo
    const reached = new Map();
    for (const r of rounds) for (const m of r.matches) for (const t of [m.home, m.away]) reached.set(teamKey(t), r.key);
    if (final?.winner) reached.set(teamKey(final.winner), "champion");
    const done = ms.filter(played);
    return {
      season, label: editionLabel(comp, season), rounds, groups, knockout,
      champion: final?.winner ?? null, runnerUp: final?.loser ?? null, final,
      teams: [...teams.values()], reached,
      played: done.length, total: ms.length, goals: done.reduce((s, m) => s + m.home.score + m.away.score, 0),
      start: ms[0]?.date ?? null, end: ms.at(-1)?.date ?? null,
      current: [...rounds].reverse().find((r) => r.matches.some(played))?.key ?? rounds[0]?.key ?? null,
      next: rounds.find((r) => r.matches.some((m) => m.status === "NS"))?.key ?? null,
    };
  });
  return {
    code, kind: comp.kind, gender: comp.gender, name: comp.name, short: SHORT_NAME[code] ?? comp.name,
    // Sin logo propio, el de la CAF (nunca iniciales)
    organizer: ORGANIZER[code] ?? "CAF", logo: `/logos/competitions/${comp.logo ? code : "caf"}.png`,
    editions, source: comp.source, fetched: comp.fetched, matches,
  };
};

const cache = new Map();
/** Competición con sus ediciones (la más reciente primero), o null. */
export const intlCompetition = (code) => {
  if (!cache.has(code)) cache.set(code, build(code));
  return cache.get(code);
};

/** Edición a mostrar: la pedida (`?ed=`) o la más reciente con algún partido jugado. */
export const pickEdition = (comp, season) =>
  comp.editions.find((e) => String(e.season) === String(season)) ?? comp.editions.find((e) => e.played > 0) ?? comp.editions[0] ?? null;

/** Resultado del partido para `key`: W / D / L, o null si no se ha jugado. */
export const outcomeFor = (m, key) => {
  if (!played(m)) return null;
  const mine = teamKey(m.home) === key ? m.home : m.away;
  const other = mine === m.home ? m.away : m.home;
  if (mine.score !== other.score) return mine.score > other.score ? "W" : "L";
  if (mine.pens != null && other.pens != null) return mine.pens > other.pens ? "W" : "L";
  return "D";
};
export const isPlayed = played;

/**
 * Participación de un equipo en las competiciones internacionales: por
 * competición y edición, su grupo (con su posición), la ronda a la que llegó
 * y sus partidos. `key`: ISO de la selección o "ISO:Club".
 */
export const participationOf = (key, { kind, gender = "men" } = {}) =>
  INTL_CODES.map(intlCompetition).filter((c) => c && (!kind || c.kind === kind) && c.gender === gender).flatMap((c) =>
    c.editions.map((e) => {
      if (!e.teams.some((t) => teamKey(t) === key)) return null;
      const group = e.groups.find((g) => g.rows.some((r) => teamKey(r) === key)) ?? null;
      const matches = e.rounds.flatMap((r) => r.matches).filter((m) => teamKey(m.home) === key || teamKey(m.away) === key)
        .sort((x, y) => x.date.localeCompare(y.date));
      return { comp: c, edition: e, group, row: group?.rows.find((r) => teamKey(r) === key) ?? null, reached: e.reached.get(key) ?? null, matches };
    }).filter(Boolean));

/** Clave de un club de nuestras ligas en estas competiciones. */
export const clubKey = (iso, name) => `${iso}:${name}`;
