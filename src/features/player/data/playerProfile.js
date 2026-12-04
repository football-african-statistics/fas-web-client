import { useQuery } from "@tanstack/react-query";
import { clubSlug, isWomenClub } from "../../country/data/countryLeagues";
import { rngOf, completeMatch } from "../../country/data/clubMatches";
import { playerValue } from "../../country/data/clubProfile";
import { toPlayer } from "../../country/hooks/useCountrySquads";
import { nationalityIso2 } from "../../../lib/nationality";
import { loadApiCountry } from "../../apiData/data/apiCountryStore";

/*
 * Ficha de un jugador de una plantilla de club de liga: datos reales de
 * Wikipedia (data/leaguePlayers.json, `pnpm data:players`) y, para lo que
 * falte, datos generados deterministas por jugador. Las estadísticas de la
 * temporada se cuentan sobre los partidos del club (los mismos de la ficha del
 * club y de cada resumen): reales donde la fuente da alineaciones y goles
 * (ESPN), generados en el resto.
 */

export const playerSlug = (name) => clubSlug(name);
export const playerPath = (countrySlug, club, name) => `/country/${countrySlug}/club/${clubSlug(club)}/player/${playerSlug(name)}`;

/** Datos reales de los jugadores de un país (carga diferida). */
export function useLeaguePlayers(iso) {
  return useQuery({
    queryKey: ["leaguePlayers", iso],
    // Datos reales estáticos (Wikipedia/Wikidata) + los de los jugadores de la API del país.
    queryFn: async () => {
      const [mod, api] = await Promise.all([import("./leaguePlayers.json"), loadApiCountry(iso)]);
      return { ...(mod.default[String(iso).toUpperCase()] ?? {}), ...(api?.players ?? {}) };
    },
    enabled: Boolean(iso),
    staleTime: Infinity,
  });
}

const HEIGHT = { GK: [184, 196], DF: [176, 192], MF: [168, 184], FW: [170, 190] };

/**
 * Ficha: { ...jugador, wiki?, born, age, birthPlace?, height, foot, value,
 * joined, contractUntil, clubs[], national[], mock[] }.
 */
export const playerProfile = ({ iso, club, player, real, country, now = new Date("2026-10-04") }) => {
  const r = rngOf(`player:${club}:${player.name}`);
  const int = (lo, hi) => lo + Math.floor(r() * (hi - lo + 1));
  const mock = [];
  const p = { ...player, ...(real ?? {}) };
  const set = (k, v) => { p[k] = v; mock.push(k); };
  if (!p.born) set("born", String(now.getFullYear() - int(p.pos === "GK" ? 20 : 18, p.pos === "GK" ? 36 : 33)));
  p.age = now.getFullYear() - Number(p.born.slice(0, 4)) - (p.born.length === 10 && p.born.slice(5) > now.toISOString().slice(5, 10) ? 1 : 0);
  // Alturas de referencia masculinas; en la liga femenina, unos 12 cm menos.
  if (!p.height) { const [lo, hi] = HEIGHT[p.pos] ?? [170, 188]; const w = isWomenClub(iso, club) ? 12 : 0; set("height", int(lo - w, hi - w)); }
  // Semilla propia para los campos añadidos después, así no cambian los valores generados de antes.
  const r2 = rngOf(`player-extra:${club}:${player.name}`);
  // Peso: Wikidata (P2067) o generado con un IMC de futbolista (21,5–24,5).
  if (!p.weight) set("weight", Math.round((21.5 + r2() * 3) * (p.height / 100) ** 2));
  // Nombre y apellido: Wikidata (P735/P734) o separando el nombre mostrado.
  const words = String(p.name ?? "").trim().split(/\s+/);
  if (p.givenName && !p.familyName && p.name?.startsWith(p.givenName + " ")) p.familyName = p.name.slice(p.givenName.length + 1);
  if (p.familyName && !p.givenName && p.name?.endsWith(" " + p.familyName)) p.givenName = p.name.slice(0, -p.familyName.length - 1);
  p.firstName = p.givenName ?? words[0] ?? null;
  p.lastName = p.familyName ?? (words.length > 1 ? words.slice(1).join(" ") : null);
  // Otras nacionalidades: solo las reales (Wikidata P27/P1532); nunca se inventan.
  const main = nationalityIso2(p.nat);
  p.otherNats = (p.nats ?? []).filter((c) => c !== main);
  // Pie y valor: los de la API cuando el jugador viene de ella; si no, generados
  // (se consume igualmente el aleatorio para no alterar los demás valores).
  const foot = r() < 0.74 ? "right" : r() < 0.9 ? "left" : "both";
  if (!p.foot) set("foot", foot);
  p.value = p.marketValue ?? playerValue(iso, club, player);
  // llegada: último tramo abierto en el club actual (real) o generado
  const here = (p.clubs ?? []).filter(([c, , to]) => to == null || c === club).at(-1);
  if (here?.[1]) p.joined = here[1];
  else set("joined", now.getFullYear() - int(0, 4));
  set("contractUntil", Math.max(p.joined + int(2, 4), now.getFullYear() + 1));
  if (!p.clubs?.length) {
    const start = Number(p.born.slice(0, 4)) + int(17, 19);
    set("clubs", [
      ...(p.joined - start >= 2 ? [[`${country} youth`, start, p.joined, int(5, 40), p.pos === "FW" ? int(2, 15) : int(0, 4)]] : []),
      [club, p.joined, null, null, null],
    ]);
  }
  p.national ??= [];
  // Partidos internacionales (Wikipedia): selección mayor y juveniles (U17…U23, olímpica). Las "A'" (solo
  // jugadores de la liga local) no cuentan como selección mayor. Sin artículo, se desconocen (null).
  const youth = (team) => /\b(?:U|Under[- ]?)\d{2}\b|\s\d{2}\s*$|olympic/i.test(team);
  const capsOf = (rows) => rows.reduce((n, [, , , apps]) => n + (apps ?? 0), 0);
  p.seniorCaps = p.wiki ? capsOf(p.national.filter(([team]) => !youth(team) && !/\bA'?\s*$/.test(team.trim()))) : null;
  p.youthCaps = p.wiki ? capsOf(p.national.filter(([team]) => youth(team))) : null;
  // Clubes anteriores: la trayectoria sin el tramo abierto del club actual, del más reciente al más antiguo.
  const current = p.clubs.filter(([, , to]) => to == null).at(-1)?.[0];
  p.previousClubs = [...new Set(p.clubs.filter(([c, , to]) => to != null && c !== club && c !== current).reverse().map(([c]) => c))];
  set("email", `${clubSlug(p.firstName ?? "player")}${p.lastName ? "." + clubSlug(p.lastName) : ""}@${clubSlug(club).replace(/-/g, "")}.example`);
  p.mock = mock;
  return p;
};

/** Estadísticas por partido que ninguna fuente publica para estas ligas. */
export const EXTRA_STATS = ["shots", "onTarget", "keyPasses", "dribbles", "duelsWon", "tackles", "interceptions", "passes", "passesOk"];

const BASE = {
  GK: { shots: [0, 0], keyPasses: [0, 1], dribbles: [0, 0], duelsWon: [1, 3], tackles: [0, 1], interceptions: [0, 2], passes: [20, 40], acc: [0.6, 0.8] },
  DF: { shots: [0, 1], keyPasses: [0, 1], dribbles: [0, 1], duelsWon: [4, 9], tackles: [1, 4], interceptions: [1, 4], passes: [30, 60], acc: [0.78, 0.92] },
  MF: { shots: [0, 3], keyPasses: [0, 3], dribbles: [0, 3], duelsWon: [4, 10], tackles: [1, 4], interceptions: [0, 3], passes: [30, 70], acc: [0.78, 0.92] },
  FW: { shots: [1, 5], keyPasses: [0, 3], dribbles: [1, 4], duelsWon: [3, 9], tackles: [0, 2], interceptions: [0, 1], passes: [12, 30], acc: [0.65, 0.82] },
};
const POS_OF_ESPN = (code) => (/^G/.test(code ?? "") ? "GK" : /^(CD|LB|RB|D|SW|WB)/.test(code ?? "") ? "DF" : /^(F|CF|ST|LW|RW|S)/.test(code ?? "") ? "FW" : code ? "MF" : null);

/**
 * Estadísticas generadas de un jugador en un partido (disparos, pases…) y su
 * nota: deterministas (semilla propia por partido y jugador, sin alterar el
 * resto) y coherentes con lo real (disparos ≥ goles, pases clave ≥
 * asistencias). La nota premia goles, asistencias y el resultado.
 */
export const playerMatchExtras = ({ matchId, name, pos, minutes, goals, assists, yellow, red, result }) => {
  const r = rngOf(`pm:${matchId}:${name}`);
  const b = BASE[pos] ?? BASE.MF;
  const f = minutes / 90;
  const n = ([lo, hi]) => Math.round((lo + r() * (hi - lo)) * f);
  const shots = Math.max(goals, n(b.shots));
  const onTarget = Math.min(shots, Math.max(goals, Math.round(shots * (0.3 + r() * 0.3))));
  const keyPasses = Math.max(assists, n(b.keyPasses));
  const dribbles = n(b.dribbles), duelsWon = n(b.duelsWon), tackles = n(b.tackles), interceptions = n(b.interceptions);
  const passes = n(b.passes);
  const passesOk = Math.round(passes * (b.acc[0] + r() * (b.acc[1] - b.acc[0])));
  const raw = 6 + goals + assists * 0.6 + onTarget * 0.1 + keyPasses * 0.1 + (tackles + interceptions) * 0.05
    - yellow * 0.3 - red * 1.5 + (result === "W" ? 0.3 : result === "L" ? -0.2 : 0) + (r() - 0.5) * 0.6;
  const rating = Math.round(Math.max(4.5, Math.min(10, minutes < 25 ? 6 + (raw - 6) * 0.5 : raw)) * 10) / 10;
  return { shots, onTarget, keyPasses, dribbles, duelsWon, tackles, interceptions, passes, passesOk, rating };
};

const emptySeason = () => ({
  apps: 0, starts: 0, minutes: 0, goals: 0, assists: 0, yellow: 0, red: 0,
  ...Object.fromEntries(EXTRA_STATS.map((k) => [k, 0])), ratingSum: 0, played: [],
});

/**
 * Temporada de todos los jugadores de un club sobre sus partidos (cada partido
 * se completa una vez): Map nombre → { apps, starts, minutes, goals, assists,
 * yellow, red, …EXTRA_STATS, ratingSum, played: [{ m, home, result, starter,
 * subIn, subOut, minutes, goals, assists, yellow, red, extras }] }.
 * `squads`: { club: { squad } }.
 */
export const clubSeason = (club, matches, squads) => {
  const squadOf = (side) => (squads?.[side.club ?? side.team]?.squad ?? []).map(toPlayer);
  const stats = new Map();
  const get = (name) => {
    if (!stats.has(name)) stats.set(name, emptySeason());
    return stats.get(name);
  };
  for (const raw of matches) {
    const m = completeMatch(raw, { h: squadOf(raw.home), a: squadOf(raw.away) });
    const side = m.home.club === club || m.home.team === club ? "h" : "a";
    const home = side === "h";
    const [f, a] = home ? [m.home.score, m.away.score] : [m.away.score, m.home.score];
    const result = f > a ? "W" : f < a ? "L" : "D";
    const posOf = new Map(squadOf(home ? raw.home : raw.away).map((x) => [x.name, x.pos]));
    const goals = (m.goals ?? []).filter((g) => g.side === side);
    const cards = (m.cards ?? []).filter((c) => c.side === side);
    const lineup = m.lineups?.[side]?.players ?? [];
    const names = new Set([...lineup.filter((x) => x[3] || x[4]).map((x) => x[1]), ...goals.map((g) => g.player), ...cards.map((c) => c.player)].filter(Boolean));
    for (const name of names) {
      const row = lineup.find((x) => x[1] === name);
      const [, , code, starter, subIn, subOut] = row ?? [null, null, null, 1, 0, 0];
      if (!starter && !subIn) continue;
      const st = get(name);
      const g = goals.filter((x) => x.player === name && !x.og).length;
      const as = goals.filter((x) => x.assist === name).length;
      const yellow = cards.filter((c) => c.player === name && !c.red).length;
      const red = cards.filter((c) => c.player === name && c.red).length;
      const minutes = starter ? (subOut ? 70 : 90) : 20;
      const extras = playerMatchExtras({ matchId: m.id, name, pos: posOf.get(name) ?? POS_OF_ESPN(code), minutes, goals: g, assists: as, yellow, red, result });
      st.apps++;
      if (starter) st.starts++;
      st.minutes += minutes;
      st.goals += g;
      st.assists += as;
      st.yellow += yellow;
      st.red += red;
      for (const k of EXTRA_STATS) st[k] += extras[k];
      st.ratingSum += extras.rating;
      st.played.push({ m, home, result, starter: Boolean(starter), subIn: Boolean(subIn), subOut: Boolean(subOut), minutes, goals: g, assists: as, yellow, red, extras });
    }
  }
  return stats;
};

/** Temporada de un jugador (ver clubSeason). */
export const seasonStats = (name, club, matches, squads) => clubSeason(club, matches, squads).get(name) ?? emptySeason();
