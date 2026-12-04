/**
 * Registro (sin red ni dependencias) de los datos de la API ya cargados por
 * país, con la forma de los datos estáticos (ver convert.js). Lo leen las
 * funciones síncronas (`leaguesFor`, `findClub`, `clubMatchesFrom`…). Es seguro
 * importarlo desde los scripts de Node (`scripts/`), que no tienen
 * `import.meta.env`: allí está siempre vacío.
 *
 * Lo rellena apiCountryStore.js (`loadApiCountry`).
 */

/**
 * ¿Se combinan los datos de la API con los estáticos? `VITE_API_DATA=off` lo
 * apaga y `=on` lo fuerza. Sin la variable: encendido, salvo en los tests
 * (para que no llamen a la red) y en Node.
 */
export const apiDataOn = () => {
  const env = import.meta.env;
  if (!env) return false;
  const v = env.VITE_API_DATA;
  if (v) return String(v).toLowerCase() !== "off";
  return env.MODE !== "test";
};

const loaded = new Map(); // ISO → datos convertidos
let version = 0;

/** Versión del registro: cambia cada vez que se carga un país (para memorizar). */
export const apiStoreVersion = () => version;

const listeners = new Set();
/** Suscripción a los cambios del registro (para `useSyncExternalStore`). */
export const subscribeApiRegistry = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };

/** Guarda los datos de un país (o nada si `data` es null). */
export const putApiCountry = (iso, data) => {
  if (!data) return;
  loaded.set(String(iso).toUpperCase(), data);
  version += 1;
  for (const fn of listeners) fn();
};

/** Países cargados. */
export const loadedApiCountries = () => [...loaded.values()];

/** Datos ya cargados de un país, o null. */
export const getApiCountry = (iso) => (apiDataOn() && iso ? loaded.get(String(iso).toUpperCase()) ?? null : null);

/** Ligas de la API de un país (forma de countryLeagues.js). */
export const apiLeaguesOf = (iso) => getApiCountry(iso)?.leagues ?? [];

/** ¿Es una liga de la API? Acepta la liga o su id (`api-…`). */
export const isApiLeague = (league) => (typeof league === "string" ? league.startsWith("api-") : Boolean(league?.api));

const leagueIdOf = (league) => (typeof league === "string" ? league : league?.id);

/** Liga de la API por su id (`api-…`) y su país: { league, iso } o null. */
export const apiLeagueById = (leagueId) => {
  if (!apiDataOn() || !leagueId) return null;
  for (const data of loaded.values()) {
    const league = data.leagues.find((l) => l.id === leagueId);
    if (league) return { league, iso: data.iso };
  }
  return null;
};

/**
 * Partido de la API por su id de página (`api-…`) en cualquier competición
 * (liga o copa): { match, league } o null.
 */
export const apiMatchById = (matchId) => {
  if (!apiDataOn() || !String(matchId ?? "").startsWith("api-")) return null;
  for (const data of loaded.values()) {
    for (const league of data.leagues) {
      const match = data.matches[league.id]?.matches.find((m) => m.id === matchId);
      if (match) return { match, league };
    }
  }
  return null;
};

/** Clasificación y partidos de una liga de la API por su id (`api-…`): { standings, matches } o null. */
export const apiLeagueData = (leagueId) => {
  if (!apiDataOn() || !leagueId) return null;
  for (const data of loaded.values()) {
    if (data.matches[leagueId] || data.standings[leagueId]) {
      return { standings: data.standings[leagueId] ?? null, matches: data.matches[leagueId] ?? null };
    }
  }
  return null;
};

/**
 * Clasificación de una liga: la de la API si es de la API; si no, la estática
 * del país cuando corresponde a esa liga (standings.json tiene una por país).
 */
export const standingsForLeague = (league, staticStandings) => {
  const id = leagueIdOf(league);
  if (!id) return null;
  if (isApiLeague(league)) return apiLeagueData(id)?.standings ?? null;
  return staticStandings?.league === id ? staticStandings : null;
};

/** Partidos de una liga (forma de matches.json): los de la API o los de ESPN si son de esa liga. */
export const matchesForLeague = (league, staticMatches) => {
  const id = leagueIdOf(league);
  if (!id) return null;
  if (isApiLeague(league)) return apiLeagueData(id)?.matches ?? null;
  return staticMatches?.league === id ? staticMatches : null;
};

/** Solo para tests: vacía el registro. */
export const resetApiRegistry = () => { loaded.clear(); version += 1; };
