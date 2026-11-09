import { completeMatch } from "./clubMatches";
import { toPlayer } from "../hooks/useCountrySquads";

/**
 * Métricas del perfil de un equipo. `better`: "high" si más es mejor, "low" si
 * menos es mejor (encajados, pérdidas…). `of(m, i)`: valor del equipo en el
 * lado `i` (0 local, 1 visitante) de un partido completo (completeMatch).
 */
export const METRICS = [
  { key: "assists", better: "high", of: (m, i) => (m.goals ?? []).filter((g) => g.side === (i ? "a" : "h") && g.assist).length },
  { key: "crosses", better: "high", of: (m, i) => m.stats?.crosses?.[i] ?? 0 },
  { key: "dribbles", better: "high", of: (m, i) => m.stats?.dribbles?.[i] ?? 0 },
  { key: "duelsWon", better: "high", of: (m, i) => m.stats?.duelsWon?.[i] ?? 0 },
  { key: "goals", better: "high", of: (m, i) => (i ? m.away.score : m.home.score) },
  { key: "goalsConceded", better: "low", of: (m, i) => (i ? m.home.score : m.away.score) },
  { key: "headShots", better: "high", of: (m, i) => m.stats?.headShots?.[i] ?? 0 },
  { key: "keyPasses", better: "high", of: (m, i) => m.stats?.keyPasses?.[i] ?? 0 },
  { key: "lostPossessions", better: "low", of: (m, i) => m.stats?.lostPossessions?.[i] ?? 0 },
  { key: "shots", better: "high", of: (m, i) => m.stats?.shots?.[i] ?? 0 },
  { key: "onTarget", better: "high", of: (m, i) => m.stats?.onTarget?.[i] ?? 0 },
  { key: "onTargetSuffered", better: "low", of: (m, i) => m.stats?.onTarget?.[1 - i] ?? 0 },
  { key: "dribblesSuffered", better: "low", of: (m, i) => m.stats?.dribbles?.[1 - i] ?? 0 },
];

const isHome = (m, club) => m.home.club === club || (!m.home.club && m.home.team === club);

/** Totales de un club sobre sus partidos jugados (los mismos que su ficha y sus resúmenes). */
export const clubTotals = (club, matches, squads) => {
  const squadOf = (side) => (squads?.[side.club ?? side.team]?.squad ?? []).map(toPlayer);
  const done = matches.filter((m) => m.status === "FT").map((raw) => completeMatch(raw, { h: squadOf(raw.home), a: squadOf(raw.away) }));
  const totals = Object.fromEntries(METRICS.map((x) => [x.key, 0]));
  for (const m of done) {
    const i = isHome(m, club) ? 0 : 1;
    for (const x of METRICS) totals[x.key] += x.of(m, i);
  }
  return { played: done.length, totals };
};

const round1 = (v) => Math.round(v * 10) / 10;

/**
 * Perfil de un club frente a su liga: por métrica, total, media por partido,
 * puesto en la liga (1 = mejor), media y máximo de la liga (por partido) y
 * `score` 0-100 (posición relativa entre el peor y el mejor de la liga).
 * `matchesOf(club)` → { matches } (clubMatchesFrom).
 */
export const clubPerformance = (clubName, league, matchesOf, squads) => {
  const rows = league.teams
    .map(([name]) => ({ name, ...clubTotals(name, matchesOf({ name, league }).matches, squads) }))
    .filter((c) => c.played > 0)
    .map((c) => ({ ...c, avg: Object.fromEntries(METRICS.map((x) => [x.key, c.totals[x.key] / c.played])) }));
  const me = rows.find((c) => c.name === clubName);
  if (!me) return null;
  const metrics = METRICS.map((x) => {
    const vals = rows.map((c) => c.avg[x.key]);
    const v = me.avg[x.key];
    const better = (o) => (x.better === "high" ? o > v : o < v);
    const max = Math.max(...vals), min = Math.min(...vals);
    const span = max - min;
    const pos = span ? (v - min) / span : 0.5;
    return {
      key: x.key,
      better: x.better,
      total: me.totals[x.key],
      avg: round1(v),
      rank: vals.filter(better).length + 1,
      leagueAvg: round1(vals.reduce((s, o) => s + o, 0) / vals.length),
      leagueMax: round1(max),
      score: Math.round(100 * (x.better === "high" ? pos : 1 - pos)),
    };
  });
  return { played: me.played, clubs: rows.length, metrics };
};

/** Filas de la pestaña Estadísticas: métricas de METRICS más posesión, córners, faltas, tarjetas y pases. */
const TABLE_EXTRA = [
  { key: "possession", avg: true, of: (m, i) => m.stats?.possession?.[i] ?? 0 },
  { key: "corners", of: (m, i) => m.stats?.corners?.[i] ?? 0 },
  { key: "fouls", of: (m, i) => m.stats?.fouls?.[i] ?? 0 },
  { key: "yellow", of: (m, i) => m.stats?.yellow?.[i] ?? 0 },
  { key: "red", of: (m, i) => m.stats?.red?.[i] ?? 0 },
  { key: "passes", of: (m, i) => m.stats?.passes?.[i] ?? 0 },
  { key: "passPct", avg: true, of: (m, i) => m.stats?.passPct?.[i] ?? 0 },
  { key: "cleanSheets", of: (m, i) => ((i ? m.home.score : m.away.score) === 0 ? 1 : 0) },
];

/**
 * Estadísticas del equipo en la temporada (mismos partidos completos que su
 * perfil y cada resumen): por métrica, total (o media si es un porcentaje),
 * por partido, en casa y fuera. [{ key, avg, total, perMatch, home, away }].
 */
export const clubStatsTable = (club, matches, squads) => {
  const squadOf = (side) => (squads?.[side.club ?? side.team]?.squad ?? []).map(toPlayer);
  const done = matches.filter((m) => m.status === "FT").map((raw) => ({ m: completeMatch(raw, { h: squadOf(raw.home), a: squadOf(raw.away) }), i: isHome(raw, club) ? 0 : 1 }));
  const rows = [...METRICS, ...TABLE_EXTRA];
  const sum = (list, x) => list.reduce((s, { m, i }) => s + x.of(m, i), 0);
  const val = (list, x) => (x.avg ? (list.length ? round1(sum(list, x) / list.length) : 0) : sum(list, x));
  const home = done.filter((d) => d.i === 0), away = done.filter((d) => d.i === 1);
  return rows.map((x) => ({
    key: x.key,
    avg: Boolean(x.avg),
    total: val(done, x),
    perMatch: done.length ? round1(sum(done, x) / done.length) : 0,
    home: val(home, x),
    away: val(away, x),
  }));
};
