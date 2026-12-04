import { useQuery } from "@tanstack/react-query";
import { clubSlug, findClubAnywhere } from "../../country/data/countryLeagues";
import { nationalityIso2 } from "../../../lib/nationality";
import { rngOf } from "../../country/data/clubMatches";
import { playerValue } from "../../country/data/clubProfile";
import { ageFromDob } from "../../../lib/entityFormat";
import { hostOf, REGIONS } from "./hosts";

/*
 * Jugadores africanos en el extranjero: los convocados reales de las 54
 * selecciones (masculinas y femeninas, Wikipedia, `pnpm data:national-teams`)
 * cuyo club juega fuera de África. Su valor de mercado es generado (no hay
 * fuente reutilizable): determinista por jugador, según la liga, la edad, los
 * partidos internacionales y la posición.
 */

/** Nivel económico de la liga de cada país anfitrión (multiplica el valor). */
const HOST_LEVEL = {
  ENG: 3.2, ES: 2.4, IT: 2.4, DE: 2.4, FR: 2, PT: 1.5, NL: 1.5, BE: 1.3, TR: 1.3, SA: 1.3,
  SCO: 0.9, CH: 0.9, AT: 0.9, DK: 0.9, GR: 0.9, US: 0.9, AE: 0.9, QA: 0.9, SE: 0.8, NO: 0.8, CZ: 0.8, RU: 0.8,
};
const POS_LEVEL = { GK: 0.65, DF: 0.85, MF: 1, FW: 1.15 };
const ageLevel = (age) => (age == null ? 0.8 : age < 21 ? 0.8 : age <= 27 ? 1 : age <= 30 ? 0.8 : age <= 33 ? 0.45 : 0.2);
const round = (v) => (v >= 1e6 ? Math.round(v / 1e5) * 1e5 : Math.round(v / 25e3) * 25e3);
/** Clubes grandes de Europa y Arabia: su plantilla vale bastante más que la media de su liga. */
const BIG_CLUBS = new Set([
  "Real Madrid", "Barcelona", "Atlético Madrid", "Manchester City", "Liverpool", "Arsenal", "Chelsea", "Manchester United", "Tottenham Hotspur",
  "Newcastle United", "Aston Villa", "Bayern Munich", "Borussia Dortmund", "Bayer Leverkusen", "RB Leipzig", "Inter Milan", "Milan", "AC Milan",
  "Juventus", "Napoli", "Roma", "Atalanta", "Paris Saint-Germain", "Marseille", "Monaco", "Lyon", "Lille", "Benfica", "Porto", "Sporting CP",
  "Galatasaray", "Fenerbahçe", "Al Hilal", "Al Nassr", "Al Ittihad", "Al Ahli",
]);

/**
 * Valor de mercado de ejemplo de un convocado que juega fuera de África:
 * nivel de la liga y del club, posición, edad y partidos internacionales,
 * con una variación por jugador (±40 %).
 */
export const abroadValue = (p, gender, hostIso) => {
  const u = rngOf(`abroad-value:${p.nation}:${p.name}`)();
  const club = BIG_CLUBS.has(p.club) ? 2.5 : 1;
  const level = (HOST_LEVEL[hostIso] ?? 0.4) * club * (POS_LEVEL[p.pos] ?? 0.9) * ageLevel(ageFromDob(p.born)) * (0.5 + Math.min(p.caps ?? 0, 80) / 80);
  // El mercado femenino es mucho menor (miles de euros).
  if (gender === "women") return Math.round((1e4 + 6e4 * level * (0.6 + 0.8 * u)) / 5e3) * 5e3;
  return round(1.5e5 + 5e6 * level * (0.6 + 0.8 * u));
};

export const nationalPlayerSlug = (name) => clubSlug(name);
/** Ficha de un convocado: `/national-teams/:iso/player/:slug` (`?gender=women`). */
export const nationalPlayerPath = (iso, name, gender = "men") => `/national-teams/${iso}/player/${nationalPlayerSlug(name)}${gender === "women" ? "?gender=women" : ""}`;

/**
 * Todos los convocados con su selección, país y región del club (host: null
 * si juega en África), club africano enlazado (si está en nuestras ligas) y
 * valor de mercado.
 */
export const nationalPlayersFrom = (squads) => Object.entries(squads).flatMap(([nation, byGender]) =>
  ["men", "women"].flatMap((gender) => (byGender?.[gender]?.players ?? []).map((raw) => {
    const p = { ...raw, nation, gender, slug: nationalPlayerSlug(raw.name) };
    const host = hostOf(raw.clubNat);
    // El club se busca en su país (clubNat), o primero en el de la selección si no se conoce.
    const african = !host && raw.club ? findClubAnywhere(raw.club, { iso: nationalityIso2(raw.clubNat), prefer: nation }) : null;
    return {
      ...p,
      host,
      african: african ? { iso: african.iso, name: african.club.name } : null,
      value: host ? abroadValue(p, gender, host.iso) : african ? playerValue(african.iso, african.club.name, raw) : abroadValue(p, gender, null),
    };
  })));

let cache = null;
/** Carga diferida de todas las convocatorias (nationalSquads.json). */
export const loadNationalPlayers = async () => {
  if (!cache) cache = nationalPlayersFrom((await import("../../nationalTeams/data/nationalSquads.json")).default);
  return cache;
};
export function useNationalPlayers() {
  return useQuery({ queryKey: ["nationalPlayers"], queryFn: loadNationalPlayers, staleTime: Infinity });
}

/** Cuenta por clave, de mayor a menor: [[clave, n]]. */
export const countBy = (list, key) => {
  const m = new Map();
  for (const x of list) { const k = key(x); if (k != null) m.set(k, (m.get(k) ?? 0) + 1); }
  return [...m.entries()].sort((a, b) => b[1] - a[1]);
};

/** Resumen de una lista de jugadores en el extranjero. */
export const abroadSummary = (list) => ({
  players: list.length,
  nations: new Set(list.map((p) => p.nation)).size,
  hosts: countBy(list, (p) => p.host.iso),
  regions: REGIONS.map((r) => [r, list.filter((p) => p.host.region === r).length]),
  byNation: countBy(list, (p) => p.nation),
  value: list.reduce((s, p) => s + p.value, 0),
  clubs: countBy(list, (p) => `${p.host.iso}|${p.club}`),
});
