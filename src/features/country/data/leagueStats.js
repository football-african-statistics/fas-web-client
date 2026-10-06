import { clubSeason, EXTRA_STATS } from "../../player/data/playerProfile";
import { toPlayer } from "../hooks/useCountrySquads";
import { scorersFor } from "../hooks/useLeagueMatches";

/**
 * Estadísticas de los jugadores de todos los clubes de una liga, contadas con
 * los mismos partidos que la ficha de cada club y de cada jugador (clubSeason),
 * así los rankings cuadran con las fichas y los resúmenes.
 * `matchesOf(club)` → { matches }; `squads`: { club: { squad } }.
 * Devuelve [{ name, club, pos, nat, apps, starts, minutes, goals, assists, yellow, red, …EXTRA_STATS, rating }].
 */
export const leagueStats = (league, matchesOf, squads) => {
  const out = [];
  for (const [clubName] of league.teams) {
    const squad = (squads?.[clubName]?.squad ?? []).map(toPlayer);
    if (!squad.length) continue;
    const { matches } = matchesOf({ name: clubName, league });
    const season = clubSeason(clubName, matches, squads);
    for (const p of squad) {
      const st = season.get(p.name);
      if (!st) { out.push({ name: p.name, club: clubName, pos: p.pos, nat: p.nat, apps: 0, starts: 0, minutes: 0, goals: 0, assists: 0, yellow: 0, red: 0, ...Object.fromEntries(EXTRA_STATS.map((k) => [k, 0])), rating: null }); continue; }
      const { played, ratingSum, ...totals } = st;
      out.push({ name: p.name, club: clubName, pos: p.pos, nat: p.nat, ...totals, rating: played.length ? Math.round((ratingSum / played.length) * 100) / 100 : null });
    }
  }
  return out;
};

/** Ranking por una estadística (con empates en el mismo puesto). */
export const rankBy = (players, key) => {
  const rows = players.filter((p) => p[key] > 0).sort((a, b) => b[key] - a[key] || a.name.localeCompare(b.name));
  return rows.map((p, i) => ({ ...p, rank: i > 0 && rows[i - 1][key] === p[key] ? null : i + 1 }))
    .map((p, i, arr) => ({ ...p, rank: p.rank ?? arr.slice(0, i).reverse().find((x) => x.rank)?.rank }));
};

/** Filas { rank, name, club, value } de cada ranking (`season`: temporada en curso). */
export const leadersOf = ({ kind, stats, standings, espn, leagueId, season }) => {
  if (kind === "scorers") {
    const ok = (d) => (d?.league === leagueId ? d : null);
    const real = scorersFor(ok(standings), ok(espn));
    // reales solo si son de la temporada en curso (la de asistencias y minutos)
    if (real?.rows.length && (!season || real.season === season)) return { season: real.season, rows: real.rows.map((r) => ({ rank: r.rank, name: r.player, club: r.club ?? null, team: r.team, value: r.goals })) };
  }
  const key = { scorers: "goals", assists: "assists", minutes: "minutes" }[kind];
  return { season: null, rows: rankBy(stats, key).map((p) => ({ rank: p.rank, name: p.name, club: p.club, team: p.club, value: p[key], pos: p.pos })) };
};
