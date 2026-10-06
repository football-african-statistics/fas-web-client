// Paso 2: normaliza los partidos de ESPN y escribe
// src/features/country/data/matches.json (+ matchesIndex.json, ligero).
//
// Forma: { ISO: { league, source, season, fetched, matches: [{ id, date, status,
//   round?, venue?, city?, home: { team, club?, score? }, away: {…},
//   goals?: [{ min, player, side: "h"|"a", pen?, og? }],
//   cards?: [{ min, player, side, red? }] }],
//   scorers?: [{ rank, player, team, club?, goals, pens }] } }
// `scorers` se calcula con los goles de cada partido cuando ESPN los publica
// (no cuenta goles en propia puerta).
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL, fileURLToPath } from "node:url";

const ROOT = process.argv[2] ?? process.cwd();
const CACHE = path.join(path.dirname(fileURLToPath(import.meta.url)), ".cache");
const { COUNTRY_LEAGUES } = await import(pathToFileURL(path.join(ROOT, "src/features/country/data/countryLeagues.js")).href);
const raw = JSON.parse(fs.readFileSync(path.join(CACHE, "events.json"), "utf8"));
const fetched = new Date(fs.statSync(path.join(CACHE, "events.json")).mtime).toISOString().slice(0, 10);

const norm = (s) => String(s ?? "")
  .normalize("NFD").replace(/[̀-ͯ]/g, "")
  .toLowerCase().replace(/\(.*?\)/g, " ").replace(/[^a-z0-9]+/g, " ")
  .replace(/\b(fc|f c|sc|s c|ac|cf|club|football|soccer|sporting|de|du|la|le|les|al|el|the)\b/g, " ")
  .replace(/\s+/g, " ").trim();
// Estadísticas del resumen de ESPN → claves cortas.
const STAT_KEYS = { possession: "possessionPct", shots: "totalShots", onTarget: "shotsOnTarget", corners: "wonCorners", fouls: "foulsCommitted", yellow: "yellowCards", red: "redCards", offsides: "offsides", saves: "saves", passes: "totalPasses", passPct: "passPct" };
const summaryOf = (id) => {
  const f = path.join(CACHE, "summary", `${id}.json`);
  return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, "utf8")) : null;
};
const STATUS = { STATUS_FULL_TIME: "FT", STATUS_FINAL: "FT", STATUS_SCHEDULED: "NS", STATUS_POSTPONED: "PST", STATUS_CANCELED: "CANC", STATUS_ABANDONED: "ABD", STATUS_IN_PROGRESS: "LIVE", STATUS_HALFTIME: "LIVE" };

/** Estadísticas { clave: [local, visitante] } y alineaciones { h, a } del resumen, si existen. */
const extraOf = (id, side) => {
  const sum = summaryOf(id);
  if (!sum) return {};
  const bySide = (arr) => Object.fromEntries(arr.filter((x) => side[x.team]).map((x) => [side[x.team], x]));
  const st = bySide(sum.stats);
  const stats = {};
  if (st.h && st.a && Object.keys(st.h.stats).length) {
    for (const [k, src] of Object.entries(STAT_KEYS)) {
      const h = Number(st.h.stats[src]), a = Number(st.a.stats[src]);
      if (Number.isFinite(h) && Number.isFinite(a)) stats[k] = k === "passPct" ? [Math.round(h * 100), Math.round(a * 100)] : [h, a];
    }
  }
  const ro = bySide(sum.rosters);
  const lineup = (r) => r && r.players.length ? { formation: r.formation, players: r.players.map((p) => [p.jersey, p.name, p.pos, p.starter ? 1 : 0, p.subIn ? 1 : 0, p.subOut ? 1 : 0]) } : null;
  const lineups = ro.h || ro.a ? { h: lineup(ro.h), a: lineup(ro.a) } : null;
  return {
    ...(Object.keys(stats).length ? { stats } : {}),
    ...(lineups?.h || lineups?.a ? { lineups } : {}),
    ...(sum.attendance ? { attendance: sum.attendance } : {}),
  };
};

const out = {};
const index = {};
for (const [iso, { slug, season, events }] of Object.entries(raw)) {
  const d1 = COUNTRY_LEAGUES[iso]?.leagues.find((l) => l.tier === 1);
  if (!d1 || !events.length) continue;
  const names = d1.teams.map(([n]) => n);
  const cache = {};
  const clubOf = (name) => {
    if (name in cache) return cache[name];
    const n = norm(name);
    let hit = names.find((c) => norm(c) === n);
    if (!hit) {
      const cand = names.filter((c) => { const a = norm(c); return a && n && (a.includes(n) || n.includes(a)); });
      hit = cand.length === 1 ? cand[0] : null;
    }
    return (cache[name] = hit ?? null);
  };
  const tally = new Map();
  const matches = events.map((e) => {
    const c = e.competitions[0];
    const side = {};
    const teams = {};
    for (const t of c.competitors) {
      const k = t.homeAway === "home" ? "h" : "a";
      side[t.team.id] = k;
      const name = t.team.displayName;
      const status = STATUS[e.status.type.name] ?? e.status.type.name;
      teams[k] = { team: name, ...(clubOf(name) ? { club: clubOf(name) } : {}), ...(status === "FT" || status === "LIVE" ? { score: Number(t.score) } : {}) };
    }
    const status = STATUS[e.status.type.name] ?? e.status.type.name;
    const det = c.details ?? [];
    const goals = det.filter((d) => d.scoringPlay && !d.shootout).map((d) => ({
      min: d.clock?.displayValue ?? null,
      player: d.athletesInvolved?.[0]?.displayName ?? null,
      side: side[d.team?.id] ?? null,
      ...(d.penaltyKick ? { pen: true } : {}),
      ...(d.ownGoal ? { og: true } : {}),
    }));
    const cards = det.filter((d) => d.yellowCard || d.redCard).map((d) => ({
      min: d.clock?.displayValue ?? null,
      player: d.athletesInvolved?.[0]?.displayName ?? null,
      side: side[d.team?.id] ?? null,
      ...(d.redCard ? { red: true } : {}),
    }));
    for (const g of goals) {
      if (g.og || !g.player || !g.side) continue;
      const team = teams[g.side].team;
      const key = `${g.player}|${team}`;
      const cur = tally.get(key) ?? { player: g.player, team, club: teams[g.side].club ?? null, goals: 0, pens: 0 };
      cur.goals++;
      if (g.pen) cur.pens++;
      tally.set(key, cur);
    }
    return {
      id: e.id,
      date: e.date,
      status,
      ...(c.venue?.fullName ? { venue: c.venue.fullName } : {}),
      ...(c.venue?.address?.city ? { city: c.venue.address.city } : {}),
      home: teams.h,
      away: teams.a,
      ...(goals.length ? { goals } : {}),
      ...(cards.length ? { cards } : {}),
      ...extraOf(e.id, side),
    };
  });
  const scorers = [...tally.values()].sort((a, b) => b.goals - a.goals || a.pens - b.pens || a.player.localeCompare(b.player));
  scorers.forEach((s, i) => { s.rank = i > 0 && scorers[i - 1].goals === s.goals ? scorers[i - 1].rank : i + 1; });
  const seasonLabel = season?.match(/^(\d{4}(?:-\d{2})?)/)?.[1]?.replace("-", "–") ?? null;
  out[iso] = {
    league: d1.id,
    source: { name: "ESPN", url: `https://www.espn.com/soccer/league/_/name/${slug}` },
    season: seasonLabel,
    fetched,
    matches,
    ...(scorers.length ? { scorers: scorers.map(({ rank, player, team, club, goals, pens }) => ({ rank, player, team, ...(club ? { club } : {}), goals, ...(pens ? { pens } : {}) })) } : {}),
  };
  const played = matches.filter((m) => m.status === "FT").length;
  const upcoming = matches.filter((m) => m.status === "NS").length;
  index[iso] = { league: d1.id, season: seasonLabel, played, upcoming, scorers: scorers.length > 0 };
  console.log(iso, seasonLabel, { played, upcoming, scorers: scorers.length, unmatched: [...new Set(matches.flatMap((m) => [m.home, m.away]).filter((t) => !t.club).map((t) => t.team))] });
}
fs.writeFileSync(path.join(ROOT, "src/features/country/data/matches.json"), JSON.stringify(out) + "\n");
fs.writeFileSync(path.join(ROOT, "src/features/country/data/matchesIndex.json"), JSON.stringify(index) + "\n");
