/**
 * Carga desde la API los datos de un país y los guarda, ya convertidos a la
 * forma de los datos estáticos, en el registro (apiRegistry.js). Así las
 * páginas del menú principal muestran a la vez lo estático (Wikipedia, ESPN) y
 * lo de la API con el mismo diseño.
 *
 * Interruptor: `VITE_API_DATA=off` muestra solo los datos estáticos (útil para
 * enseñar la web mientras la API de dev tenga datos de prueba).
 */
import {
  fetchCountryCompetitions,
  fetchStagesAndSeasons,
  fetchCompetitionMatches,
  fetchStageStandings,
  fetchTeamPlayers,
  fetchSupportData,
  fetchApiCountryCodes,
} from "../api/apiDataApi";
import { buildApiCountry, mainStageOf } from "./convert";
import { apiDataOn, getApiCountry, putApiCountry, loadedApiCountries, resetApiRegistry } from "./apiRegistry";

export {
  apiDataOn, getApiCountry, apiLeaguesOf, isApiLeague, apiLeagueData, standingsForLeague, matchesForLeague, apiStoreVersion,
} from "./apiRegistry";

const pending = new Map(); // ISO → Promise
const empty = new Set(); // ISO sin competiciones en la API

/** Datos de apoyo comunes a todos los países (una sola petición). */
let supportPromise = null;
const loadSupport = () => {
  supportPromise ??= Promise.all([fetchStagesAndSeasons(), fetchSupportData()])
    .then(([a, b]) => ({ ...a, ...b }))
    .catch((e) => { supportPromise = null; throw e; });
  return supportPromise;
};

/** Países (ISO) con competiciones nacionales en la API, o null si no se pudo saber. */
let codesPromise = null;
const apiCountryCodes = () => {
  codesPromise ??= fetchApiCountryCodes()
    .then((codes) => new Set(codes))
    .catch(() => { codesPromise = null; return null; });
  return codesPromise;
};

/**
 * Carga (una vez) los datos de la API de un país. Nunca lanza: si la API falla
 * o está apagada, devuelve null y las páginas siguen con lo estático.
 */
export const loadApiCountry = (iso) => {
  if (!apiDataOn() || !iso) return Promise.resolve(null);
  const up = String(iso).toUpperCase();
  const have = getApiCountry(up);
  if (have || empty.has(up)) return Promise.resolve(have);
  if (pending.has(up)) return pending.get(up);
  const p = (async () => {
    try {
      // Solo los países con competiciones en la API (una petición para todos).
      const codes = await apiCountryCodes();
      if (codes && !codes.has(up)) { empty.add(up); return null; }
      const competitions = await fetchCountryCompetitions(up);
      const leagues = competitions.filter((c) => ["LEAGUE", "HYBRID", "CUP"].includes(c.competitionType));
      if (!leagues.length) { empty.add(up); return null; }
      const { stages, seasons, coaches, stadiums, events } = await loadSupport();
      const matchesByCompetition = Object.fromEntries(await Promise.all(leagues.map(async (c) => [c.id, await fetchCompetitionMatches(c.id)])));
      const standingsByStage = Object.fromEntries(await Promise.all(leagues.map(async (c) => {
        const stage = mainStageOf(stages, c.id);
        return [stage?.id ?? `none-${c.id}`, stage ? await fetchStageStandings(stage.id).catch(() => []) : []];
      })));
      const teamIds = new Set();
      for (const rows of Object.values(standingsByStage)) for (const r of rows) if (r.team?.id) teamIds.add(r.team.id);
      for (const ms of Object.values(matchesByCompetition)) for (const m of ms) for (const tm of [m.homeTeam, m.awayTeam]) if (tm?.id) teamIds.add(tm.id);
      const playersByTeam = Object.fromEntries(await Promise.all([...teamIds].map(async (id) => [id, await fetchTeamPlayers(id).catch(() => [])])));
      const data = buildApiCountry({ iso: up, competitions: leagues, stages, seasons, matchesByCompetition, standingsByStage, playersByTeam, coaches, stadiums, events });
      putApiCountry(up, data);
      return data;
    } catch {
      return null;
    } finally {
      pending.delete(up);
    }
  })();
  pending.set(up, p);
  return p;
};

/**
 * Busca una entidad de la API (por su id) en todos los países que tienen
 * competiciones: { iso, ref } o null. Para redirigir las rutas antiguas
 * (`/club?team=`, `/player/:id`, `/league/:id`, `/match/:id`) a las nuevas.
 * @param {"team"|"player"|"competition"|"match"|"coach"} kind
 */
export const findApiEntity = async (kind, id) => {
  if (!apiDataOn() || !id) return null;
  const hit = (data) => (data?.ids[kind]?.[id] !== undefined ? { iso: data.iso, ref: data.ids[kind][id] } : null);
  for (const data of loadedApiCountries()) if (hit(data)) return hit(data);
  const codes = await apiCountryCodes();
  if (!codes) return null;
  for (const iso of codes) {
    const found = hit(await loadApiCountry(iso));
    if (found) return found;
  }
  return null;
};

/** Carga todos los países con competiciones en la API: [datos convertidos]. Nunca lanza. */
export const loadAllApiCountries = async () => {
  if (!apiDataOn()) return [];
  const codes = await apiCountryCodes();
  if (!codes) return [];
  return (await Promise.all([...codes].map((iso) => loadApiCountry(iso)))).filter(Boolean);
};

/** Solo para tests: vacía el almacén. */
export const resetApiStore = () => { resetApiRegistry(); pending.clear(); empty.clear(); supportPromise = null; codesPromise = null; };
