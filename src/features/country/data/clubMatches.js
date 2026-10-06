import { clubSlug } from "./countryLeagues";

/*
 * Partidos de un club cuando la fuente no los publica (todo determinista: el
 * mismo club genera siempre los mismos partidos).
 * - mockClubMatches: resultados de la temporada. Si el club está en la
 *   clasificación real, cuadran con su PJ, G, E, P, GF y GC.
 * - completeMatch: completa un partido (real o no) con lo que le falte: goles
 *   con goleador y minuto (coherentes con el marcador), tarjetas,
 *   estadísticas y alineaciones (con jugadores de las plantillas reales).
 * Los campos generados quedan listados en `mock` (no se muestran).
 */

const hash = (s) => {
  let h = 2166136261;
  for (const ch of String(s)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return h >>> 0;
};
/** Generador pseudoaleatorio con semilla (mulberry32). */
export const rngOf = (seed) => {
  let a = hash(seed);
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
const int = (r, lo, hi) => lo + Math.floor(r() * (hi - lo + 1));
const shuffle = (r, arr) => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};

/** Último día de la temporada que tiene sentido para los partidos generados. */
const seasonEnd = (season, updated) => {
  const y = Number(String(season ?? "").slice(0, 4));
  if (updated && !Number.isNaN(new Date(updated).getTime())) return new Date(updated);
  if (!y || y >= 2026) return new Date("2026-09-27T15:00:00Z");
  return String(season).includes("–") ? new Date(`${y + 1}-05-24T15:00:00Z`) : new Date(`${y}-11-29T15:00:00Z`);
};

/**
 * Resultados de un club en su liga.
 * @param {{ club: string, teams: string[], row?: object, season?: string, updated?: string }} p
 *   `teams`: clubes de la liga; `row`: su fila de la clasificación (pld, w, d, l, gf, ga).
 */
export const mockClubMatches = ({ club, teams, row, season, updated }) => {
  const r = rngOf(`matches:${club}:${season}`);
  const rivals = shuffle(r, teams.filter((t) => t !== club));
  if (!rivals.length) return [];
  const n = row?.pld != null ? Math.min(row.pld, 40) : 10;
  if (!n) return [];
  // Resultado de cada partido (G/E/P) según la clasificación, o aleatorio.
  const outcomes = row?.w != null
    ? shuffle(r, [...Array(row.w).fill("W"), ...Array(row.d).fill("D"), ...Array(row.l).fill("L")]).slice(0, n)
    : Array.from({ length: n }, () => (r() < 0.42 ? "W" : r() < 0.5 ? "D" : "L"));
  const goals = outcomes.map((o) => (o === "W" ? [1, 0] : o === "L" ? [0, 1] : [0, 0]));
  let gfLeft = (row?.gf ?? outcomes.reduce((s, o) => s + (o === "W" ? int(r, 1, 3) : o === "D" ? int(r, 0, 1) : int(r, 0, 1)), 0)) - goals.reduce((s, g) => s + g[0], 0);
  let gaLeft = (row?.ga ?? outcomes.reduce((s, o) => s + (o === "L" ? int(r, 1, 3) : o === "D" ? 0 : int(r, 0, 1)), 0)) - goals.reduce((s, g) => s + g[1], 0);
  const idx = (o) => outcomes.map((x, i) => (x === o ? i : -1)).filter((i) => i >= 0);
  // empates con goles (mismos a favor y en contra)
  for (const i of shuffle(r, idx("D"))) {
    const k = Math.min(int(r, 0, 2), gfLeft, gaLeft);
    if (k > 0) { goals[i] = [k, k]; gfLeft -= k; gaLeft -= k; }
  }
  // goles a favor: victorias (o, si no hay, derrotas sin igualar al rival)
  const wins = idx("W"), losses = idx("L");
  for (let guard = 0; gfLeft > 0 && guard < 500; guard++) {
    if (wins.length) { goals[wins[int(r, 0, wins.length - 1)]][0]++; gfLeft--; continue; }
    const i = losses.find((j) => goals[j][0] + 1 < goals[j][1]);
    if (i == null) break;
    goals[i][0]++; gfLeft--;
  }
  // goles en contra: derrotas (o victorias sin igualar)
  for (let guard = 0; gaLeft > 0 && guard < 500; guard++) {
    if (losses.length) { goals[losses[int(r, 0, losses.length - 1)]][1]++; gaLeft--; continue; }
    const i = wins.find((j) => goals[j][1] + 1 < goals[j][0]);
    if (i == null) break;
    goals[i][1]++; gaLeft--;
  }
  const end = seasonEnd(season, updated);
  return outcomes.map((_, i) => {
    const rival = rivals[i % rivals.length];
    const home = i % 2 === 0;
    const [f, a] = goals[i];
    const date = new Date(end.getTime() - (n - 1 - i) * 7 * 864e5);
    date.setUTCHours([13, 15, 16, 18][int(r, 0, 3)], 0, 0, 0);
    const us = { team: club, club, score: f };
    const them = { team: rival, club: rival, score: a };
    return {
      id: `m-${clubSlug(club)}-${i + 1}`,
      date: date.toISOString().replace(/:00\.000Z$/, "Z"),
      status: "FT",
      home: home ? us : them,
      away: home ? them : us,
      mock: ["result"],
    };
  }).reverse();
};

const WEIGHT = { FW: 6, MF: 3, DF: 1, GK: 0 };
const pick = (r, players, weighted = true) => {
  const pool = players.flatMap((p) => Array(weighted ? (WEIGHT[p.pos] ?? 2) : 1).fill(p));
  return pool.length ? pool[int(r, 0, pool.length - 1)] : null;
};

/** Sistemas de juego posibles (defensas-…-delanteros). */
export const FORMATIONS = ["4-3-3", "4-2-3-1", "4-4-2", "3-5-2", "4-1-4-1", "3-4-3", "5-3-2", "4-4-1-1"];

/**
 * Sistema de un club cuando la fuente no lo publica: uno por club, siempre el
 * mismo (lo usan sus alineaciones generadas, su ficha y la de su entrenador).
 */
export const formationOf = (club) => FORMATIONS[Math.floor(rngOf(`formation:${club}`)() * FORMATIONS.length)];

/** Nº de defensas, centrocampistas y delanteros de un sistema ("4-2-3-1" → [4, 5, 1]). */
export const formationLines = (formation) => {
  const n = String(formation).split("-").map(Number);
  return [n[0], n.slice(1, -1).reduce((a, b) => a + b, 0), n[n.length - 1]];
};

/** Medidas del campo dibujado (horizontal, portería propia a la izquierda). */
export const PITCH = { W: 105, H: 68 };

/** Coordenadas de los 11 puntos de un sistema: portero y cada línea hacia la portería rival. */
export const pitchDots = (formation) => {
  const lines = String(formation).split("-").map(Number);
  const rows = [[1], ...lines.map((n) => Array(n).fill(0))];
  const xOf = (i) => (i === 0 ? 8 : 22 + ((i - 1) * 64) / Math.max(1, lines.length - 1));
  return rows.flatMap((row, i) => row.map((_, j) => ({ x: xOf(i), y: ((j + 1) * PITCH.H) / (row.length + 1) })));
};

/**
 * Punto del campo de un jugador según su posición (GK, DF, MF, FW) en un
 * sistema: portero, defensa, la línea media central o la delantera. Dentro de
 * la línea, un puesto fijo por jugador (`seed`).
 */
export const pitchSlotOf = (formation, pos, seed = 0) => {
  const lines = formation.split("-").map(Number);
  if (pos === "GK") return 0;
  const line = pos === "DF" ? 0 : pos === "FW" ? lines.length - 1 : Math.max(1, Math.floor((lines.length - 1) / 2));
  const before = 1 + lines.slice(0, line).reduce((a, b) => a + b, 0);
  return before + (Math.abs(seed) % lines[line]);
};

/** Once inicial (con el sistema del club si la plantilla lo permite) + suplentes que entran. */
const mockLineup = (r, squad, formation = "4-3-3") => {
  if (squad.length < 11) return null;
  const [df, mf, fw] = formationLines(formation);
  const by = (pos) => shuffle(r, squad.filter((p) => p.pos === pos));
  const xi = [...by("GK").slice(0, 1), ...by("DF").slice(0, df), ...by("MF").slice(0, mf), ...by("FW").slice(0, fw)];
  const rest = shuffle(r, squad.filter((p) => !xi.includes(p)));
  while (xi.length < 11 && rest.length) xi.push(rest.shift());
  // los cambios generados son de jugadores de campo
  const subs = rest.filter((p) => p.pos !== "GK").slice(0, 3);
  const out = shuffle(r, xi.filter((p) => p.pos !== "GK")).slice(0, subs.length);
  return {
    formation,
    players: [
      ...xi.map((p) => [p.no, p.name, p.pos, 1, 0, out.includes(p) ? 1 : 0]),
      ...subs.map((p) => [p.no, p.name, p.pos, 0, 1, 0]),
    ],
  };
};

/**
 * Partido completo para su resumen: añade lo que falte (goles, tarjetas,
 * estadísticas, alineaciones) a partir del marcador y de las plantillas.
 * `squads`: { h: [jugador], a: [jugador] } con { no, pos, name }.
 */
export const completeMatch = (m, squads = {}) => {
  const r = rngOf(`detail:${m.id}`);
  const mock = [...(m.mock ?? [])];
  const out = { ...m };
  const sq = { h: squads.h ?? [], a: squads.a ?? [] };
  if (!m.goals && (m.home.score || m.away.score)) {
    const goals = [];
    for (const side of ["h", "a"]) {
      const n = side === "h" ? m.home.score : m.away.score;
      for (let i = 0; i < n; i++) {
        const p = pick(r, sq[side]);
        goals.push({ min: `${int(r, 2, 90)}'`, player: p?.name ?? null, side, ...(r() < 0.1 ? { pen: true } : {}) });
      }
    }
    out.goals = goals.sort((x, y) => parseInt(x.min, 10) - parseInt(y.min, 10));
    mock.push("goals");
  }
  // Asistencias (ninguna fuente las publica): un compañero en el 70 % de los goles.
  if ((out.goals ?? []).some((g) => !g.og && g.assist === undefined)) {
    out.goals = out.goals.map((g) => {
      if (g.og || g.pen || g.assist !== undefined || r() > 0.7) return { ...g, assist: g.assist ?? null };
      const mates = sq[g.side].filter((p) => p.name !== g.player && p.pos !== "GK");
      return { ...g, assist: pick(r, mates)?.name ?? null };
    });
    mock.push("assists");
  }
  if (!m.cards) {
    const cards = [];
    for (const side of ["h", "a"]) {
      for (let i = int(r, 0, 4); i > 0; i--) cards.push({ min: `${int(r, 10, 90)}'`, player: pick(r, sq[side], false)?.name ?? null, side });
      if (r() < 0.06) cards.push({ min: `${int(r, 30, 90)}'`, player: pick(r, sq[side], false)?.name ?? null, side, red: true });
    }
    out.cards = cards.sort((x, y) => parseInt(x.min, 10) - parseInt(y.min, 10));
    mock.push("cards");
  }
  if (!m.stats) {
    const pos = int(r, 35, 65);
    const hs = int(r, 5, 16) + m.home.score, as = int(r, 4, 14) + m.away.score;
    const ht = Math.min(hs, m.home.score + int(r, 1, 5)), at = Math.min(as, m.away.score + int(r, 1, 4));
    const count = (side, red) => out.cards.filter((c) => c.side === side && Boolean(c.red) === red).length;
    out.stats = {
      possession: [pos, 100 - pos],
      shots: [hs, as],
      onTarget: [ht, at],
      corners: [int(r, 1, 10), int(r, 1, 8)],
      fouls: [int(r, 7, 18), int(r, 7, 18)],
      yellow: [count("h", false), count("a", false)],
      red: [count("h", true), count("a", true)],
      offsides: [int(r, 0, 5), int(r, 0, 5)],
      saves: [Math.max(0, at - m.away.score), Math.max(0, ht - m.home.score)],
      passes: [Math.round(pos * int(r, 7, 9)), Math.round((100 - pos) * int(r, 7, 9))],
      passPct: [int(r, 68, 88), int(r, 65, 86)],
    };
    mock.push("stats");
  }
  // Estadísticas que ninguna fuente publica (centros, regates, duelos, remates de
  // cabeza, pases clave, pérdidas): semilla propia para no alterar las demás.
  if (out.stats && out.stats.crosses === undefined) {
    const r2 = rngOf(`detail-extra:${m.id}`);
    const st = out.stats;
    const side = (i) => {
      const pos = (st.possession?.[i] ?? 50) / 50; // 1 = posesión repartida
      const shots = st.shots?.[i] ?? int(r2, 6, 14);
      return {
        crosses: Math.round(int(r2, 9, 20) * pos),
        dribbles: Math.round(int(r2, 7, 15) * pos),
        duelsWon: int(r2, 42, 62),
        headShots: Math.min(shots, int(r2, 0, 4)),
        keyPasses: Math.max(st.onTarget?.[i] ?? 0, Math.round(shots * (0.5 + r2() * 0.5))),
        lostPossessions: Math.round(int(r2, 48, 66) * (1.15 - (st.passPct?.[i] ?? 78) / 500)),
      };
    };
    const h = side(0), aw = side(1);
    out.stats = { ...st, ...Object.fromEntries(Object.keys(h).map((k) => [k, [h[k], aw[k]]])) };
    mock.push("extraStats");
  }
  if (!m.lineups) {
    const h = mockLineup(r, sq.h, formationOf(m.home.club ?? m.home.team)), a = mockLineup(r, sq.a, formationOf(m.away.club ?? m.away.team));
    if (h || a) { out.lineups = { h, a }; mock.push("lineups"); }
  }
  out.mock = mock;
  return out;
};

/** ¿Juega el club como local en este partido? */
const isHome = (m, club) => m.home.club === club || (!m.home.club && m.home.team === club);

/**
 * Resumen de los partidos de un club (más recientes primero, de
 * clubMatchesFrom): partidos jugados, racha de los 5 últimos (del más antiguo
 * al más reciente), goles a favor/en contra y victorias, empates y derrotas
 * en casa y fuera.
 */
export const clubSummary = (club, matches) => {
  const done = matches.filter((m) => m.status === "FT");
  const res = done.map((m) => {
    const home = isHome(m, club);
    const [f, a] = home ? [m.home.score, m.away.score] : [m.away.score, m.home.score];
    return { home, f, a, o: f > a ? "W" : f < a ? "L" : "D", m };
  });
  const count = (o, home) => res.filter((x) => x.o === o && x.home === home).length;
  const split = (o) => ({ total: count(o, true) + count(o, false), home: count(o, true), away: count(o, false) });
  return {
    played: res.length,
    trend: res.slice(0, 5).reverse().map((x) => ({ o: x.o, m: x.m })),
    gf: res.reduce((s, x) => s + x.f, 0),
    ga: res.reduce((s, x) => s + x.a, 0),
    w: split("W"),
    d: split("D"),
    l: split("L"),
  };
};

/**
 * Sistema principal de un club: el más usado en sus alineaciones reales
 * (ESPN) o, si no las hay, el suyo (formationOf). Devuelve { formation, real }.
 */
export const mainFormationOf = (club, matches) => {
  const seen = {};
  for (const m of matches) {
    const f = m.lineups?.[isHome(m, club) ? "h" : "a"]?.formation;
    if (f && /^\d(-\d)+$/.test(f)) seen[f] = (seen[f] ?? 0) + 1;
  }
  const best = Object.entries(seen).sort((a, b) => b[1] - a[1])[0];
  return best ? { formation: best[0], real: true } : { formation: formationOf(club), real: false };
};
