import { rngOf } from "../../country/data/clubMatches";
import { playerEvents } from "./playerSeason";

/*
 * Highlights del jugador: vídeos por tipo de acción según sus cualidades.
 * Cada categoría reúne clips (partido + minuto + duración) de la temporada:
 *  - goles y asistencias: sus jugadas reales del partido (mismos minutos que la
 *    cronología);
 *  - las que tienen estadística (disparos, pases clave, regates, duelos,
 *    entradas, intercepciones, pases): tantos clips como acciones, con tope;
 *  - el resto (centros, despejes, posicionamiento…): generados, deterministas,
 *    con un peso según la posición (un portero no tiene clips de desmarques).
 * Las categorías se ordenan por lo que más destaca el jugador (su puntuación
 * frente a los de su posición, `playerPerformance`) y se ocultan las vacías.
 * Aún no hay vídeos: cada clip abre el vídeo de su partido (`#video`).
 */

const CAP = 10;
// key → { stat: total de la temporada, metric: métrica de playerPerformance, w: peso por posición }
export const HIGHLIGHT_CATEGORIES = [
  { key: "goals", icon: "⚽", events: ["goal", "penalty"], metric: "goals" },
  { key: "assists", icon: "🅰️", events: ["assist"], metric: "assists" },
  { key: "passes", icon: "🎯", stat: "passes", metric: "passes" },
  { key: "crosses", icon: "↗️", w: { GK: 0, DF: 0.6, MF: 0.7, FW: 0.5 } },
  { key: "keyPasses", icon: "🔑", stat: "keyPasses", metric: "keyPasses" },
  { key: "shots", icon: "🥅", stat: "shots", metric: "shots" },
  { key: "accelerations", icon: "⚡", stat: "dribbles", metric: "dribbles" },
  { key: "defDuels", icon: "🛡️", stat: "duelsWon", metric: "duelsWon" },
  { key: "oneVsOne", icon: "🤺", w: { GK: 0.5, DF: 1, MF: 0.5, FW: 0.15 }, metric: "tackles" },
  { key: "interceptions", icon: "✋", stat: "interceptions", metric: "interceptions" },
  { key: "clearances", icon: "🦶", w: { GK: 0.8, DF: 1, MF: 0.3, FW: 0.1 } },
  { key: "tackles", icon: "🧹", stat: "tackles", metric: "tackles" },
  { key: "positioning", icon: "📐", w: { GK: 0.9, DF: 1, MF: 0.6, FW: 0.15 } },
  { key: "offBall", icon: "🏃", w: { GK: 0, DF: 0.3, MF: 0.8, FW: 1 } },
  { key: "coverDepth", icon: "📏", w: { GK: 0.5, DF: 1, MF: 0.5, FW: 0.1 } },
  { key: "aerial", icon: "🤾", w: { GK: 0.6, DF: 0.9, MF: 0.4, FW: 0.7 } },
  { key: "looseBall", icon: "🔄", w: { GK: 0.2, DF: 0.7, MF: 1, FW: 0.6 } },
  { key: "fouls", icon: "🟨", w: { GK: 0.1, DF: 0.6, MF: 0.6, FW: 0.4 } },
  { key: "throwIns", icon: "🙌", w: { GK: 0, DF: 0.6, MF: 0.25, FW: 0.1 } },
];

const sortClips = (clips) => [...clips].sort((a, b) => String(b.x.m.date).localeCompare(String(a.x.m.date)) || a.min - b.min);

/**
 * { report, best, categories: [{ key, icon, clips, strength }] } para un
 * jugador. `played` = seasonStats(...).played, `perf` = playerPerformance(...).
 */
export const playerHighlights = ({ name, club, pos, played, perf }) => {
  const scoreOf = Object.fromEntries((perf?.metrics ?? []).map((m) => [m.key, m.score]));
  const totals = played.reduce((t, x) => {
    for (const [k, v] of Object.entries(x.extras)) if (typeof v === "number") t[k] = (t[k] ?? 0) + v;
    return t;
  }, {});
  const categories = HIGHLIGHT_CATEGORIES.map((c) => {
    const r = rngOf(`hl:${club}:${name}:${c.key}`);
    const dur = () => 6 + Math.floor(r() * 9);
    let clips;
    if (c.events) {
      clips = played.flatMap((x) => playerEvents(name, [x]).filter((e) => c.events.includes(e.kind)).map((e) => ({ x, min: e.min, dur: dur() })));
    } else {
      const n = c.stat
        ? Math.min(CAP, totals[c.stat] ?? 0)
        : Math.min(CAP, Math.round((c.w[pos] ?? 0.3) * played.length * (0.6 + r() * 0.8)));
      clips = Array.from({ length: played.length ? n : 0 }, () => {
        const x = played[Math.floor(r() * played.length)];
        // minuto dentro de lo que jugó: el titular desde el inicio, el suplente al final
        const from = x.starter ? 1 : Math.max(1, 91 - x.minutes);
        return { x, min: from + Math.floor(r() * Math.max(1, x.minutes)), dur: dur() };
      });
    }
    const score = c.metric != null ? scoreOf[c.metric] : undefined;
    // Relevancia: su puntuación frente a su posición o, sin métrica, el peso de su posición.
    const rel = score ?? Math.round((c.w?.[pos] ?? 0.3) * 80);
    return { key: c.key, icon: c.icon, clips: sortClips(clips.map((clip) => ({ ...clip, cat: c.key }))), rel, strength: score != null && score >= 70 };
  }).filter((c) => c.clips.length > 0)
    .sort((a, b) => b.rel - a.rel || b.clips.length - a.clips.length);

  // Mejores acciones: goles y asistencias, y después las acciones de sus partidos con mejor nota.
  const byRating = (a, b) => b.x.extras.rating - a.x.extras.rating;
  const pick = (k) => categories.find((c) => c.key === k)?.clips ?? [];
  const best = [...pick("goals"), ...pick("assists"), ...[...pick("keyPasses"), ...pick("shots"), ...pick("accelerations"), ...pick("defDuels")].sort(byRating)].slice(0, 8);
  // Informe automático: un resumen de todas las categorías (hasta 3 clips de cada una), por fecha.
  const report = sortClips(categories.flatMap((c) => c.clips.slice(0, 3)));
  return {
    report: { key: "report", icon: "📋", clips: report },
    best: { key: "best", icon: "⭐", clips: best },
    categories,
  };
};

/** Duración total de unos clips como m:ss. */
export const clipsDuration = (clips) => {
  const s = clips.reduce((n, c) => n + c.dur, 0);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};
