/**
 * Helpers puros para mapear partidos y eventos de la API al shape que usan el
 * Match Center y la ficha de partido (el mismo que `data/fixtures.js`).
 */
import { splitDateTime } from "../../../lib/dateTime";

/** Estado de la API → pestaña del Match Center (result | fixture | null = oculto). */
export const tabOfStatus = (status) => {
  if (status === "FINISHED") return "result";
  if (status === "SCHEDULED" || status === "LIVE" || status === "POSTPONED") return "fixture";
  return null; // CANCELLED
};

/**
 * Partido de la API → tarjeta del Match Center.
 * @param {object} match MatchType
 * @param {{ teamName?: (id)=>string|undefined, venueName?: (id)=>string|undefined, league?: string }} ctx
 */
export const toMatchCard = (match, { teamName = () => undefined, venueName = () => undefined, league } = {}) => {
  const { date, time } = splitDateTime(match.kickOff);
  return {
    id: match.id,
    status: tabOfStatus(match.status),
    apiStatus: match.status,
    league: league ?? "—",
    date,
    time,
    home: teamName(match.homeTeamId) ?? "—",
    away: teamName(match.awayTeamId) ?? "—",
    homeTeamId: match.homeTeamId,
    awayTeamId: match.awayTeamId,
    homeCrest: "⚽",
    awayCrest: "⚽",
    homeGoals: match.homeScore ?? 0,
    awayGoals: match.awayScore ?? 0,
    venue: venueName(match.stadiumId) ?? "—",
  };
};

/** Orden del Match Center: resultados del más reciente al más antiguo; próximos del más cercano al más lejano. */
export const sortForTab = (cards, tab) =>
  [...cards].sort((a, b) => {
    const ka = `${a.date} ${a.time}`;
    const kb = `${b.date} ${b.time}`;
    return tab === "result" ? kb.localeCompare(ka) : ka.localeCompare(kb);
  });

const GOAL_TYPES = new Set(["GOAL", "PENALTY", "OWN_GOAL"]);

/**
 * Eventos de un partido → goles { id, text } ("Bahoken 23' (pen.)"),
 * ordenados por minuto. `playerName(id)` resuelve el nombre del jugador.
 */
export const scorerEvents = (events, matchId, playerName = () => undefined) =>
  (events ?? [])
    .filter((e) => e.matchId === matchId && GOAL_TYPES.has(e.eventType))
    .sort((a, b) => a.minute - b.minute || (a.addedTime ?? 0) - (b.addedTime ?? 0))
    .map((e) => {
      const minute = e.addedTime ? `${e.minute}+${e.addedTime}'` : `${e.minute}'`;
      const suffix = e.eventType === "PENALTY" ? " (pen.)" : e.eventType === "OWN_GOAL" ? " (o.g.)" : "";
      return { id: e.id, text: `${playerName(e.playerId) ?? "—"} ${minute}${suffix}` };
    });

/** Igual que scorerEvents pero solo el texto de cada línea. */
export const scorerLines = (events, matchId, playerName) =>
  scorerEvents(events, matchId, playerName).map((g) => g.text);

/**
 * Estadísticas por equipo → filas "local - visitante" para la ficha.
 * Devuelve [] si falta alguno de los dos equipos.
 */
export const statRows = (teamStats, homeTeamId, awayTeamId) => {
  const home = (teamStats ?? []).find((s) => s.teamId === homeTeamId);
  const away = (teamStats ?? []).find((s) => s.teamId === awayTeamId);
  if (!home || !away) return [];
  const fmt = (v, pct) => (v === null || v === undefined ? "—" : pct ? `${v}%` : String(v));
  return [
    ["Possession", "possession", true],
    ["Shots", "totalShots"],
    ["Shots on target", "shotsOnTarget"],
    ["Corners", "corners"],
    ["Fouls", "fouls"],
    ["Offsides", "offsides"],
  ].map(([label, key, pct]) => ({ label, value: `${fmt(home[key], pct)} - ${fmt(away[key], pct)}` }));
};

/**
 * Partidos de un equipo → lista "últimos resultados + próximo" de ClubPage:
 * los 3 últimos FINISHED (del más reciente al más antiguo) y el siguiente
 * SCHEDULED. El color del marcador indica victoria / empate / derrota.
 */
export const teamFixtures = (matches, teamId, teamName = () => undefined) => {
  const mine = (matches ?? []).filter((m) => m.homeTeamId === teamId || m.awayTeamId === teamId);
  const byKickOff = (a, b) => String(a.kickOff ?? "").localeCompare(String(b.kickOff ?? ""));
  const label = (m) => `${teamName(m.homeTeamId) ?? "—"} vs ${teamName(m.awayTeamId) ?? "—"}`;
  const played = mine.filter((m) => m.status === "FINISHED").sort(byKickOff).reverse().slice(0, 3);
  const next = mine.filter((m) => m.status === "SCHEDULED").sort(byKickOff)[0];
  const rows = played.map((m) => {
    const own = m.homeTeamId === teamId ? m.homeScore : m.awayScore;
    const other = m.homeTeamId === teamId ? m.awayScore : m.homeScore;
    const scoreV = own > other ? "var(--green)" : own === other ? "var(--gold)" : "var(--red)";
    return { id: m.id, date: splitDateTime(m.kickOff).date, match: label(m), score: `${m.homeScore ?? 0}–${m.awayScore ?? 0}`, scoreV };
  });
  if (next) rows.push({ id: next.id, date: `${splitDateTime(next.kickOff).date} — NEXT`, match: label(next), score: "vs", scoreV: "var(--text3)", next: true });
  return rows;
};
