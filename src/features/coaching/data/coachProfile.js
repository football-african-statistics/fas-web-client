import COACHES from "./clubCoaches.json";
import { COUNTRY_LEAGUES, clubSlug, findClub } from "../../country/data/countryLeagues";
import { AFRICA_COUNTRIES } from "../../map/data/africaCountries";
import { rngOf, formationOf } from "../../country/data/clubMatches";
import { buildPerf } from "../../../lib/profilePerf";
import { getApiCountry } from "../../apiData/data/apiRegistry.js";

/*
 * Ficha de un entrenador de club de liga nacional: datos reales de Wikipedia /
 * Wikidata (data/clubCoaches.json, `pnpm data:coaches`) y, para lo que falte,
 * datos generados deterministas (mismo entrenador → mismos datos, distintos
 * entre entrenadores). Los campos generados se listan en `mock`.
 */

const POSITIONS = ["goalkeeper", "defender", "midfielder", "forward"];
const EUROPE = /Portugal|France|Spain|Belgium|Germany|Italy|Netherlands|Serbia|Croatia|England|Scotland|Romania|Switzerland|Denmark|Sweden|Bosnia|Greece|Austria|Ireland/i;

/** Entrenador de un club (por slug de club) o null. */
export const coachOf = (iso, clubParam) => {
  const club = findClub(iso, clubParam);
  // Estático (Wikipedia) o, si no, el entrenador de la API del club.
  const rec = club ? COACHES[String(iso).toUpperCase()]?.[clubSlug(club.name)] ?? getApiCountry(iso)?.coaches?.[clubSlug(club.name)] : null;
  return rec ? { ...rec, club } : null;
};

/** Ruta de la ficha del entrenador de un club. */
export const coachPath = (iso, clubName) => `/coaches/${String(iso).toLowerCase()}/${clubSlug(clubName)}`;

/** ¿Tiene ficha de entrenador este club? */
export const hasCoach = (iso, clubName) => Boolean(COACHES[String(iso).toUpperCase()]?.[clubSlug(clubName)] ?? getApiCountry(iso)?.coaches?.[clubSlug(clubName)]);

const cities = (iso) => [...new Set((COUNTRY_LEAGUES[iso]?.leagues ?? []).flatMap((l) => l.teams.map(([, c]) => c)).filter(Boolean))];

/**
 * Ficha completa: { name, club, born, age, birthPlace, nationality, position,
 * licence, formation, appointed, contractUntil, coached[], played[], mock[] }.
 */
export const coachProfile = (iso, rec, now = new Date("2026-10-04")) => {
  const r = rngOf(`coach:${iso}:${rec.name}`);
  const int = (lo, hi) => lo + Math.floor(r() * (hi - lo + 1));
  const pick = (arr) => arr[Math.floor(r() * arr.length)];
  const shuffle = (arr) => {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  };
  const mock = [];
  const country = AFRICA_COUNTRIES[iso]?.name ?? iso;
  const p = { ...rec };
  const set = (k, v) => { p[k] = v; mock.push(k); };

  if (!p.born) set("born", String(now.getFullYear() - int(38, 64)));
  p.age = now.getFullYear() - Number(p.born.slice(0, 4)) - (p.born.length === 10 && p.born.slice(5) > now.toISOString().slice(5, 10) ? 1 : 0);
  if (!p.nationality) set("nationality", country);
  if (!p.birthPlace && p.nationality === country) { const cs = cities(iso); if (cs.length) set("birthPlace", pick(cs)); }
  if (!p.position) set("position", pick(POSITIONS));
  // Licencia: la de la API si la tiene (se consume igualmente el aleatorio).
  const licence = EUROPE.test(p.nationality) ? "UEFA Pro" : pick(["CAF Pro", "CAF Pro", "CAF A", "CAF A", "CAF B"]);
  if (p.license) p.licence = p.license; else set("licence", licence);
  set("formation", formationOf(rec.club?.name ?? rec.name)); // el sistema del club (también en sus alineaciones)

  // Llegada al club actual: último tramo abierto de su trayectoria real, si lo hay.
  const current = (p.coached ?? []).filter(([, , to]) => to == null).at(-1);
  if (current?.[1]) p.appointed = current[1];
  else set("appointed", int(2022, 2026));
  set("contractUntil", Math.max(p.appointed + int(1, 3), now.getFullYear() + 1));

  // Trayectoria como entrenador: real o 2-4 clubes anteriores del país (sin repetir).
  if (!p.coached?.length) {
    const others = (COUNTRY_LEAGUES[iso]?.leagues ?? []).flatMap((l) => l.teams.map(([n]) => n)).filter((n) => n !== rec.club?.name);
    const prev = [];
    let end = p.appointed;
    for (const n of shuffle(others).slice(0, int(2, 4))) {
      const start = end - int(1, 3);
      prev.unshift([n, start, end]);
      end = start;
    }
    set("coached", [...prev, [rec.club?.name ?? "—", p.appointed, null]]);
  }
  if (!p.played?.length) {
    const others = (COUNTRY_LEAGUES[iso]?.leagues ?? []).flatMap((l) => l.teams.map(([n]) => n));
    const start = Number(p.born.slice(0, 4)) + int(17, 20);
    let y = start;
    set("played", shuffle(others).slice(0, int(2, 4)).map((n) => { const a = y; y += int(2, 5); return [n, a, y]; }));
  }
  p.mock = mock;
  return p;
};

/**
 * Perfil de un entrenador frente a los demás entrenadores de su liga
 * (lib/profilePerf), con los resultados de sus equipos en la temporada
 * (`summaries`: { club: clubSummary }) y su ficha: % de victorias, puntos y
 * goles por partido, goles encajados (menos es mejor), años en el club y
 * clubes dirigidos.
 */
export const coachPerformance = (iso, clubName, league, summaries) => {
  const group = league.teams.map(([club]) => {
    const rec = COACHES[String(iso).toUpperCase()]?.[clubSlug(club)] ?? getApiCountry(iso)?.coaches?.[clubSlug(club)];
    const prof = rec ? coachProfile(iso, { ...rec, club: { name: club, league } }) : null;
    return { club, s: summaries[club] ?? null, prof };
  }).filter((x) => x.s?.played);
  const me = group.find((x) => x.club === clubName);
  if (!me) return null;
  const per = (f) => (x) => f(x.s) / x.s.played;
  return buildPerf(group, me, [
    { key: "winPct", better: "high", of: per((s) => s.w.total * 100) },
    { key: "ppg", better: "high", of: per((s) => s.w.total * 3 + s.d.total) },
    { key: "goalsFor", better: "high", of: per((s) => s.gf) },
    { key: "goalsAgainst", better: "low", of: per((s) => s.ga) },
    { key: "yearsAtClub", better: "high", of: (x) => (x.prof ? 2026 - x.prof.appointed : null) },
    { key: "clubsCoached", better: "high", of: (x) => (x.prof ? x.prof.coached.length : null) },
  ]);
};
