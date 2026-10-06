import APPOINTMENTS from "./cafAppointments.json";
import { intlCompetition } from "../../competitions/data/international";

/*
 * Ámbito de cada oficial de la lista FIFA:
 * - FIFA: está en la lista de árbitros internacionales FIFA de su federación
 *   (todos los de fifaReferees.json).
 * - CAF: la CAF lo ha designado en sus competiciones (AFCON, clasificación,
 *   CHAN, WAFCON, Champions League, Copa Confederación). La clasificación
 *   africana al Mundial la designa la FIFA: cuenta como partido internacional,
 *   no como designación CAF. Designaciones reales: el árbitro de cada partido
 *   en ESPN cruzado con la lista FIFA (`scripts/international/3-officials.mjs`).
 */

const keyOf = (iso, name) => `${String(iso).toUpperCase()}|${name}`;

/** Competiciones que designa la FIFA (no la CAF). */
const FIFA_APPOINTED = new Set(["wc-qualifiers"]);

/** ¿Tiene designaciones de la CAF? */
export const isCafReferee = (iso, name) => (APPOINTMENTS[keyOf(iso, name)] ?? []).some(([code]) => !FIFA_APPOINTED.has(code));

/** Ámbitos del oficial: ["FIFA"] o ["FIFA", "CAF"]. */
export const refereeBodies = (iso, name) => (isCafReferee(iso, name) ? ["FIFA", "CAF"] : ["FIFA"]);

/**
 * Partidos de la CAF que ha dirigido, del más reciente al más antiguo:
 * [{ comp, edition, match }].
 */
export const cafMatchesOf = (iso, name) => (APPOINTMENTS[keyOf(iso, name)] ?? []).map(([code, season, id]) => {
  const comp = intlCompetition(code);
  const match = comp?.matches.find((m) => m.id === id);
  return match ? { comp, edition: comp.editions.find((e) => e.season === season) ?? null, match } : null;
}).filter(Boolean).sort((a, b) => b.match.date.localeCompare(a.match.date));

/** Competiciones de la CAF que ha dirigido: [{ comp, n }] (más partidos primero). */
export const cafCompetitionsOf = (iso, name) => {
  const m = new Map();
  for (const x of cafMatchesOf(iso, name)) m.set(x.comp.code, { comp: x.comp, n: (m.get(x.comp.code)?.n ?? 0) + 1 });
  return [...m.values()].sort((a, b) => b.n - a.n);
};

/** Número de oficiales con designaciones de la CAF por país. */
export const cafCountByCountry = Object.keys(APPOINTMENTS).reduce((acc, k) => {
  const [iso, name] = k.split("|");
  if (isCafReferee(iso, name)) acc[iso] = (acc[iso] ?? 0) + 1;
  return acc;
}, {});
