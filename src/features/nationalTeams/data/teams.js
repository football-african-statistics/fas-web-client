/**
 * Selecciones nacionales (masculina y femenina) de los 54 países africanos,
 * mientras la API no tenga esa información. Fuente: Wikipedia (artículo de
 * cada selección), extraída con `pnpm data:national-teams`.
 *
 * nationalTeams.json: { [ISO]: { men?, women? } } con apodo, federación,
 * seleccionador, capitán, ranking FIFA (actual / máximo / mínimo), récords y
 * competiciones ({ name, appearances: { count, first, last }, best }).
 * Las convocatorias van aparte (nationalSquads.json) y se cargan bajo demanda.
 */
import data from "./nationalTeams.json";
import CRESTS from "./nationalCrests.json";
import { buildPerf } from "../../../lib/profilePerf";

export const NATIONAL_TEAMS = data;
export const GENDERS = ["men", "women"];

export const teamOf = (iso, gender = "men") => (iso ? NATIONAL_TEAMS[iso]?.[gender] ?? null : null);

/**
 * Seleccionador tal como lo da la fuente (Wikipedia, nationalTeams.json):
 * { name, interim } o null si el puesto está vacante o no se conoce.
 */
export const coachOfTeam = (team) => {
  const raw = String(team?.coach ?? "").trim();
  if (!raw || /^(vacant|n\/a|-)$/i.test(raw)) return null;
  return { name: raw.replace(/\s*\(interim\)\s*/i, "").trim(), interim: /\(interim\)/i.test(raw) };
};

/** Competición del palmarés por nombre (p. ej. Copa Africana o Mundial). */
export const competitionOf = (team, re) => team?.competitions.find((c) => re.test(c.name)) ?? null;
export const AFCON_RE = /Africa Cup of Nations/i;
export const WORLD_CUP_RE = /^(FIFA )?(Women's )?World Cup$/i;

/**
 * Escudos de las selecciones (`pnpm data:national-crests`): ficheros en
 * public/crests/national/<iso>-<gender>.png y metadatos ({ file, license,
 * source, shared? }) en nationalCrests.json. `shared`: la femenina usa el
 * escudo de la federación (el de la masculina).
 */
export const nationalCrestOf = (iso, gender = "men") => (iso ? CRESTS[String(iso).toUpperCase()]?.[gender] ?? null : null);

export const nationalCrestUrl = (iso, gender = "men") => {
  const g = gender === "women" && nationalCrestOf(iso, "women")?.shared ? "men" : gender;
  return `${import.meta.env.BASE_URL}crests/national/${String(iso).toLowerCase()}-${g}.png`;
};

/**
 * Escudo de la federación del país para lo que no tiene logo propio (ligas,
 * academias), como hacen los portales de datos con las copas nacionales. Sin
 * escudo de la selección, la bandera.
 */
export const nationalBadgeUrl = (iso) => {
  if (!iso) return null;
  return nationalCrestOf(iso, "men") ? nationalCrestUrl(iso, "men") : `${import.meta.env.BASE_URL}flags/${String(iso).toLowerCase()}.png`;
};

/** Nombre de la federación del país (sin el nombre en otros idiomas), o null. */
export const federationOf = (iso) => teamOf(iso, "men")?.association?.split(" · ")[0].trim() || null;

/** Nº de títulos de un "best" del tipo "Champions (1990, 2019)". */
export const titlesOf = (best) => (/^(Champions|Winners)/i.test(best ?? "") ? (String(best).match(/\b(19|20)\d\d\b/g) ?? [null]).length : 0);

const yearOf = (s) => Number(String(s ?? "").match(/\b(18|19|20)\d\d\b/)?.[0]) || null;

/**
 * Perfil de una selección frente a las demás selecciones africanas del mismo
 * sexo (lib/profilePerf): ranking FIFA actual y mejor, Copa Africana
 * (participaciones y títulos), Mundial, otros títulos, antigüedad y, con la
 * convocatoria (`players`: [{ iso, caps, goals, club }] de todas), partidos y
 * goles internacionales y jugadores en ligas fuera de África.
 */
export const nationalTeamPerformance = (iso, gender, players = [], isAfricanClub = () => true, now = 2026) => {
  const teams = Object.entries(NATIONAL_TEAMS).filter(([, v]) => v[gender]).map(([code, v]) => ({ code, team: v[gender] }));
  const me = teams.find((x) => x.code === iso);
  if (!me) return null;
  const squadOf = (code) => players.filter((p) => p.iso === code);
  const titles = (team, re) => team.competitions.filter((c) => (re ? re.test(c.name) : !AFCON_RE.test(c.name) && !WORLD_CUP_RE.test(c.name) && !/Women'?s? Africa|Africa Women/i.test(c.name)))
    .reduce((s, c) => s + titlesOf(c.best), 0);
  const afcon = (team) => team.competitions.find((c) => AFCON_RE.test(c.name) || /Africa (Women )?Cup of Nations|Women's Africa Cup/i.test(c.name)) ?? null;
  const avg = (list, f) => (list.length ? list.reduce((s, p) => s + (f(p) ?? 0), 0) / list.length : null);
  const metrics = [
    { key: "rankCurrent", better: "low", of: (x) => x.team.ranking.current?.value ?? null },
    { key: "rankHighest", better: "low", of: (x) => x.team.ranking.highest?.value ?? null },
    { key: "afconApps", better: "high", of: (x) => afcon(x.team)?.appearances?.count ?? 0 },
    { key: "afconTitles", better: "high", of: (x) => titlesOf(afcon(x.team)?.best) },
    { key: "wcApps", better: "high", of: (x) => competitionOf(x.team, WORLD_CUP_RE)?.appearances?.count ?? 0 },
    { key: "otherTitles", better: "high", of: (x) => titles(x.team) },
    { key: "history", better: "high", of: (x) => (yearOf(x.team.firstMatch) ? now - yearOf(x.team.firstMatch) : null) },
    { key: "squadCaps", better: "high", of: (x) => avg(squadOf(x.code), (p) => p.caps) },
    { key: "squadGoals", better: "high", of: (x) => (squadOf(x.code).length ? squadOf(x.code).reduce((s, p) => s + (p.goals ?? 0), 0) : null) },
    { key: "abroad", better: "high", of: (x) => (squadOf(x.code).length ? (100 * squadOf(x.code).filter((p) => p.club && !isAfricanClub(p.club)).length) / squadOf(x.code).length : null) },
  ];
  return buildPerf(teams, me, metrics);
};
