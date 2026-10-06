import { rngOf } from "../../country/data/clubMatches";
import { playerValue } from "../../country/data/clubProfile";
import { clubSlug } from "../../country/data/countryLeagues";

/*
 * Vistas de la temporada de un jugador a partir de clubSeason (los mismos
 * partidos que la ficha del club y cada resumen): comparativa con los de su
 * posición en la liga, cronología de eventos e historial de traspasos.
 */

const per90 = (v, minutes) => (minutes ? (v * 90) / minutes : 0);
const passPct = (p) => (p.passes ? (p.passesOk / p.passes) * 100 : 0);

/**
 * Métricas del perfil del jugador (por 90' salvo % de pases). `better`: "high"
 * si más es mejor, "low" si menos.
 */
export const PLAYER_METRICS = [
  { key: "goals", better: "high", of: (p) => per90(p.goals, p.minutes) },
  { key: "assists", better: "high", of: (p) => per90(p.assists, p.minutes) },
  { key: "shots", better: "high", of: (p) => per90(p.shots, p.minutes) },
  { key: "onTarget", better: "high", of: (p) => per90(p.onTarget, p.minutes) },
  { key: "keyPasses", better: "high", of: (p) => per90(p.keyPasses, p.minutes) },
  { key: "dribbles", better: "high", of: (p) => per90(p.dribbles, p.minutes) },
  { key: "duelsWon", better: "high", of: (p) => per90(p.duelsWon, p.minutes) },
  { key: "tackles", better: "high", of: (p) => per90(p.tackles, p.minutes) },
  { key: "interceptions", better: "high", of: (p) => per90(p.interceptions, p.minutes) },
  { key: "passes", better: "high", of: (p) => per90(p.passes, p.minutes) },
  { key: "passPct", better: "high", of: passPct },
  { key: "cards", better: "low", of: (p) => per90(p.yellow + p.red * 2, p.minutes) },
];

const round1 = (v) => Math.round(v * 10) / 10;

/**
 * Perfil de un jugador frente a los de su misma posición en la liga con al
 * menos 90' (leagueStats): por métrica, total, valor por 90', puesto, media y
 * máximo del grupo y `score` 0-100. Mismo formato que clubPerformance.
 */
export const playerPerformance = (name, club, players) => {
  const me = players.find((p) => p.name === name && p.club === club);
  if (!me || !me.minutes) return null;
  const peers = players.filter((p) => p.pos === me.pos && p.minutes >= 90);
  if (!peers.includes(me)) peers.push(me);
  const totals = { passPct: Math.round(passPct(me)), cards: me.yellow + me.red };
  const metrics = PLAYER_METRICS.map((x) => {
    const vals = peers.map(x.of);
    const v = x.of(me);
    const better = (o) => (x.better === "high" ? o > v : o < v);
    const max = Math.max(...vals), min = Math.min(...vals);
    const pos = max - min ? (v - min) / (max - min) : 0.5;
    return {
      key: x.key,
      better: x.better,
      total: totals[x.key] ?? me[x.key],
      avg: round1(v),
      rank: vals.filter(better).length + 1,
      leagueAvg: round1(vals.reduce((s, o) => s + o, 0) / vals.length),
      leagueMax: round1(max),
      score: Math.round(100 * (x.better === "high" ? pos : 1 - pos)),
    };
  });
  return { played: me.apps, clubs: peers.length, metrics };
};

/**
 * Cronología de eventos del jugador (más recientes primero): goles,
 * asistencias, tarjetas y cambios. [{ m, min, kind, other }].
 */
export const playerEvents = (name, played) => played.flatMap((x) => {
  const side = x.home ? "h" : "a";
  const out = [];
  for (const g of x.m.goals ?? []) {
    if (g.side !== side || g.og) continue;
    if (g.player === name) out.push({ m: x.m, min: parseInt(g.min, 10), kind: g.pen ? "penalty" : "goal", other: g.assist ?? null });
    if (g.assist === name) out.push({ m: x.m, min: parseInt(g.min, 10), kind: "assist", other: g.player });
  }
  for (const c of x.m.cards ?? []) if (c.side === side && c.player === name) out.push({ m: x.m, min: parseInt(c.min, 10), kind: c.red ? "red" : "yellow", other: null });
  if (x.subIn) out.push({ m: x.m, min: 70, kind: "subIn", other: null });
  if (x.subOut) out.push({ m: x.m, min: 70, kind: "subOut", other: null });
  return out.sort((a, b) => a.min - b.min);
});

/**
 * Historial de traspasos a partir de la trayectoria por clubes (años reales
 * de Wikipedia o generados): cada cambio de club es un traspaso con tipo
 * (cantera, cesión, libre o traspaso) e importe generado (determinista). El
 * jugador cedido al club actual figura como cesión.
 * [{ year, from, to, type, fee }] del más reciente al más antiguo.
 */
export const playerTransfers = ({ iso, club, player, clubs, loanFrom }) => {
  const r = rngOf(`transfers:${club}:${player.name}`);
  const value = playerValue(iso, club, player);
  const rows = [];
  for (let i = 1; i < clubs.length; i++) {
    const [from] = clubs[i - 1];
    const [to, year] = clubs[i];
    const youth = /youth|academy|juvenil|u-?\d\d/i.test(from);
    const isLoan = (i === clubs.length - 1 && loanFrom) || (!youth && r() < 0.15);
    const free = !youth && !isLoan && r() < 0.3;
    const type = youth ? "promotion" : isLoan ? "loan" : free ? "free" : "transfer";
    const fee = type === "transfer" ? Math.round((value * (0.25 + r() * 0.75) * (0.6 + (i / clubs.length) * 0.4)) / 25000) * 25000 : 0;
    rows.push({ year: year ?? null, from: i === clubs.length - 1 && loanFrom ? loanFrom : from, to, type, fee });
  }
  return rows.reverse();
};

/** Mismo club aunque el nombre de la trayectoria lleve sufijos ("Al Ahly SC" = "Al Ahly"). */
const sameClub = (a, b) => {
  const x = clubSlug(String(a).trim()), y = clubSlug(b);
  return x === y || x.startsWith(`${y}-`) || y.startsWith(`${x}-`);
};

/**
 * Traspasos de un club: llegadas (jugadores de su plantilla cuyo último
 * traspaso es hacia él) y salidas (jugadores de otros clubes del país cuyo
 * traspaso sale de él), con la misma trayectoria e importes que la ficha de
 * cada jugador. `profileOf(club, player)` → ficha (playerProfile).
 * Devuelve { arrivals, departures }: [{ player, club, year, from, to, type, fee }].
 */
export const clubTransfers = ({ iso, club, squads, profileOf }) => {
  const arrivals = [], departures = [];
  for (const [owner, data] of Object.entries(squads ?? {})) {
    for (const player of data?.squad ?? []) {
      const p = profileOf(owner, player);
      const rows = playerTransfers({ iso, club: owner, player: p, clubs: p.clubs, loanFrom: p.loanFrom });
      // Llegada: su último traspaso, si viene de otro club (no una vuelta desde el propio).
      if (owner === club && rows[0] && !sameClub(rows[0].from, club)) arrivals.push({ player: p, club: owner, ...rows[0] });
      if (owner !== club) for (const r of rows) if (sameClub(r.from, club)) departures.push({ player: p, club: owner, ...r });
    }
  }
  const byYear = (a, b) => (b.year ?? 0) - (a.year ?? 0) || b.fee - a.fee;
  return { arrivals: arrivals.sort(byYear), departures: departures.sort(byYear) };
};
