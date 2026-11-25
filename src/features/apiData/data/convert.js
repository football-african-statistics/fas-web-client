/**
 * Conversión de los datos de la API a la forma de los datos estáticos de las
 * páginas del menú principal, para que se pinten con los mismos componentes:
 *
 *  - ligas: como `countryLeagues.js` ({ id, tier, name, season, teams: [[nombre, ciudad]] }),
 *    con id `api-<competitionId>` y `api: { competitionId, stageId }`;
 *  - clasificación: como `standings.json` ({ league, seasons: [{ season, tables: [{ rows }] }] });
 *  - partidos: como `matches.json` de ESPN ({ id, date, status, home: { team, club, score }, away, goals, cards });
 *  - plantillas: como `squads/<iso>.json` ({ coach, squad: [[dorsal, pos, nac, nombre, rol]] });
 *  - datos reales de jugador: como `leaguePlayers.json` ({ born, height, weight, foot, value… }).
 *
 * Todo es puro (sin red) para poder probarlo aparte.
 */
import { clubSlug } from "../../country/data/countryLeagues";

export const API_PREFIX = "api-";
export const apiLeagueId = (competitionId) => `${API_PREFIX}${competitionId}`;
export const apiMatchId = (matchId) => `${API_PREFIX}${matchId}`;
export const isApiId = (id) => String(id ?? "").startsWith(API_PREFIX);
export const rawApiId = (id) => (isApiId(id) ? String(id).slice(API_PREFIX.length) : null);

/** Slug de jugador igual que `playerPath` (playerProfile.js). */
export const playerSlug = (name) => clubSlug(name);

const POS = { GOALKEEPER: "GK", DEFENDER: "DF", MIDFIELDER: "MF", FORWARD: "FW" };
const FOOT = { RIGHT: "right", LEFT: "left", AMBIDEXTROUS: "both" };
const STATUS = { FINISHED: "FT", SCHEDULED: "NS", POSTPONED: "PST", LIVE: "LIVE", CANCELLED: "CANC" };
const LEAGUE_TYPES = new Set(["LEAGUE", "HYBRID", "CUP"]);
const isCup = (c) => c.competitionType === "CUP";

export const fullNameOf = (p) => [p?.firstName, p?.lastName].filter(Boolean).join(" ").trim();

/** "Season 2026" → "2026". */
const seasonLabel = (season) => (season?.name ? String(season.name).replace(/^season\s+/i, "") : null);

const minuteOf = (e) => (e.minute == null ? null : `${e.minute}${e.addedTime ? `+${e.addedTime}` : ""}'`);

/** Fase principal de una competición: la de liga (ROUND_ROBIN) o la primera por orden. */
export const mainStageOf = (stages, competitionId) => {
  const own = stages.filter((s) => s.competitionId === competitionId).sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
  return own.find((s) => s.stageType === "ROUND_ROBIN") ?? own[0] ?? null;
};

/**
 * Goles y tarjetas de un partido a partir de sus eventos. Las asistencias son
 * eventos ASSIST aparte: se emparejan con el gol del mismo equipo y minuto.
 * Devuelve {} si el partido no tiene eventos (la ficha los completará).
 */
export const eventsToDetail = (match, events, playerName) => {
  const own = events.filter((e) => e.matchId === match.id);
  if (!own.length) return {};
  const sideOf = (teamId) => (teamId === match.homeTeam?.id ? "h" : "a");
  const other = (side) => (side === "h" ? "a" : "h");
  const assists = own.filter((e) => e.eventType === "ASSIST");
  const goals = own
    .filter((e) => ["GOAL", "PENALTY", "OWN_GOAL"].includes(e.eventType))
    .map((e) => {
      const og = e.eventType === "OWN_GOAL";
      const side = og ? other(sideOf(e.teamId)) : sideOf(e.teamId);
      const assist = og ? null : assists.find((a) => a.teamId === e.teamId && a.minute === e.minute && a.playerId !== e.playerId);
      return {
        min: minuteOf(e),
        player: playerName(e.playerId) ?? null,
        side,
        ...(e.eventType === "PENALTY" ? { pen: true } : {}),
        ...(og ? { og: true } : {}),
        assist: assist ? playerName(assist.playerId) ?? null : (e.secondaryPlayerId ? playerName(e.secondaryPlayerId) ?? null : null),
      };
    });
  const cards = own
    .filter((e) => e.eventType === "YELLOW_CARD" || e.eventType === "RED_CARD")
    .map((e) => ({ min: minuteOf(e), player: playerName(e.playerId) ?? null, side: sideOf(e.teamId), ...(e.eventType === "RED_CARD" ? { red: true } : {}) }));
  const byMin = (a, b) => parseInt(a.min, 10) - parseInt(b.min, 10);
  return { goals: goals.sort(byMin), cards: cards.sort(byMin) };
};

/** Partido de la API → partido con la forma de ESPN (matches.json). */
export const toMatch = (m, { events = [], playerName = () => null, stadiumOf = () => null } = {}) => {
  const venue = stadiumOf(m.stadiumId);
  const played = m.status === "FINISHED";
  return {
    id: apiMatchId(m.id),
    apiId: m.id,
    date: m.kickOff,
    status: STATUS[m.status] ?? m.status,
    ...(venue ? { venue: venue.name, city: venue.city?.name ?? null } : {}),
    ...(m.attendance ? { attendance: m.attendance } : {}),
    home: { team: m.homeTeam?.name ?? "—", club: m.homeTeam?.name ?? "—", score: played ? m.homeScore ?? 0 : null, apiTeamId: m.homeTeam?.id ?? null },
    away: { team: m.awayTeam?.name ?? "—", club: m.awayTeam?.name ?? "—", score: played ? m.awayScore ?? 0 : null, apiTeamId: m.awayTeam?.id ?? null },
    ...(played ? eventsToDetail(m, events, playerName) : {}),
  };
};

/** Sistema a partir de los titulares (sin portero): "4-3-3". */
const formationFrom = (starters) => {
  const n = (pos) => starters.filter((p) => p[2] === pos).length;
  const lines = [n("DF"), n("MF"), n("FW")].filter((x) => x > 0);
  return lines.length >= 2 && lines.reduce((a, b) => a + b, 0) === 10 ? lines.join("-") : null;
};

/**
 * Alineaciones de la API (`matchLineups`) → { h, a } con la forma de ESPN:
 * { formation, players: [[dorsal, nombre, pos, titular, entra, sale]] }.
 * `playerOf(id)`: { name, pos } del jugador. null si no hay alineaciones.
 */
export const toLineups = (match, rows, playerOf = () => null) => {
  if (!rows?.length) return null;
  const side = (teamId) => {
    const own = rows.filter((r) => r.teamId === teamId);
    if (!own.length) return null;
    const players = own
      .map((r) => {
        const info = playerOf(r.playerId) ?? {};
        const starter = r.role !== "SUBSTITUTE";
        return [r.shirtNumber != null ? String(r.shirtNumber) : "", info.name ?? r.playerName ?? "—", r.isGoalkeeper ? "GK" : info.pos ?? "MF", starter ? 1 : 0, 0, 0];
      })
      .sort((a, b) => b[3] - a[3] || (a[2] === "GK" ? -1 : b[2] === "GK" ? 1 : 0));
    const starters = players.filter((p) => p[3] === 1);
    return { formation: formationFrom(starters), players };
  };
  const h = side(match.home.apiTeamId), a = side(match.away.apiTeamId);
  return h || a ? { h, a } : null;
};

/** Estadísticas de equipo de la API (`teamMatchStatistics`) → pares [local, visitante] de matches.json. */
export const toStats = (match, rows) => {
  if (!rows?.length) return null;
  const h = rows.find((r) => r.teamId === match.home.apiTeamId), a = rows.find((r) => r.teamId === match.away.apiTeamId);
  if (!h || !a) return null;
  const pair = (k) => (h[k] != null && a[k] != null ? [h[k], a[k]] : undefined);
  const out = {
    possession: pair("possession"),
    shots: pair("totalShots"),
    onTarget: pair("shotsOnTarget"),
    corners: pair("corners"),
    fouls: pair("fouls"),
    offsides: pair("offsides"),
  };
  return Object.fromEntries(Object.entries(out).filter(([, v]) => v));
};

/** Fila compacta de plantilla ([dorsal, pos, nac, nombre, rol]) de un jugador de la API. */
export const toSquadRow = (p) => {
  const row = [p.shirtNumber != null ? String(p.shirtNumber) : "", POS[p.position] ?? null, p.nationality ?? null, fullNameOf(p)];
  if (p.isCaptain) row.push("captain");
  return row;
};

/** Datos reales de un jugador de la API con la forma de leaguePlayers.json. */
export const toRealPlayer = (p) => ({
  apiId: p.id,
  ...(p.dateOfBirth ? { born: p.dateOfBirth } : {}),
  ...(p.heightCm ? { height: p.heightCm } : {}),
  ...(p.weightKg ? { weight: p.weightKg } : {}),
  ...(FOOT[p.preferredFoot] ? { foot: FOOT[p.preferredFoot] } : {}),
  ...(p.marketValue ? { marketValue: p.marketValue } : {}),
  ...(p.imageUrl ? { imageUrl: p.imageUrl } : {}),
  givenName: p.firstName ?? undefined,
  familyName: p.lastName ?? undefined,
});

/** Clasificación de la API (filas con `team`) → forma de standings.json, una tabla por grupo. */
export const toStandings = (leagueId, season, rows) => {
  if (!rows.length) return null;
  const groups = [...new Set(rows.map((r) => r.group ?? null))];
  const tables = groups.map((g) => ({
    name: g ? `Group ${g}` : "League table",
    rows: rows
      .filter((r) => (r.group ?? null) === g)
      .sort((a, b) => a.position - b.position)
      .map((r) => ({
        pos: r.position,
        team: r.team?.name ?? "—",
        club: r.team?.name ?? "—",
        pld: r.played, w: r.won, d: r.drawn, l: r.lost,
        gf: r.goalsFor, ga: r.goalsAgainst, gd: r.goalDifference, pts: r.points,
        apiTeamId: r.team?.id ?? null,
      })),
  }));
  return { league: leagueId, seasons: [{ season, tables }] };
};

/**
 * Todo lo de un país en la API con la forma de los datos estáticos.
 * @param {{ iso: string, competitions: object[], stages: object[], seasons: object[],
 *   matchesByCompetition: Record<string, object[]>, standingsByStage: Record<string, object[]>,
 *   playersByTeam: Record<string, object[]>, coaches?: object[], stadiums?: object[], events?: object[] }} input
 */
export const buildApiCountry = ({ iso, competitions, stages, seasons, matchesByCompetition, standingsByStage, playersByTeam, coaches = [], stadiums = [], events = [] }) => {
  const up = String(iso).toUpperCase();
  const playerById = new Map(Object.values(playersByTeam).flat().map((p) => [p.id, p]));
  const playerName = (id) => (id && playerById.has(id) ? fullNameOf(playerById.get(id)) : null);
  const stadiumById = new Map(stadiums.map((s) => [s.id, s]));
  const stadiumOf = (id) => (id ? stadiumById.get(id) ?? null : null);

  const out = { iso: up, leagues: [], standings: {}, matches: {}, squads: {}, players: {}, coaches: {}, ids: { team: {}, player: {}, competition: {}, match: {}, coach: {} } };

  const leagueComps = competitions
    .filter((c) => LEAGUE_TYPES.has(c.competitionType))
    // Ligas por división y, detrás, las copas (un club se abre por su liga).
    .sort((a, b) => Number(isCup(a)) - Number(isCup(b)) || (a.divisionLevel ?? 9) - (b.divisionLevel ?? 9));

  for (const comp of leagueComps) {
    const leagueId = apiLeagueId(comp.id);
    const stage = mainStageOf(stages, comp.id);
    const season = seasonLabel(seasons.find((s) => s.id === comp.seasonId));
    const apiMatches = matchesByCompetition[comp.id] ?? [];
    const table = stage ? standingsByStage[stage.id] ?? [] : [];

    // Equipos: los de la clasificación y, si no hay, los de sus partidos.
    const teams = new Map();
    for (const r of table) if (r.team) teams.set(r.team.id, r.team);
    for (const m of apiMatches) for (const tm of [m.homeTeam, m.awayTeam]) if (tm && !teams.has(tm.id)) teams.set(tm.id, tm);

    out.leagues.push({
      id: leagueId,
      tier: comp.divisionLevel ?? 1,
      name: comp.name,
      season,
      ...(comp.gender === "FEMININE" ? { gender: "women" } : {}),
      logo: comp.logoUrl ?? null,
      ...(isCup(comp) ? { cup: true } : {}),
      teams: [...teams.values()].map((tm) => [tm.name, null]),
      api: { competitionId: comp.id, stageId: stage?.id ?? null },
    });
    out.ids.competition[comp.id] = leagueId;

    const st = toStandings(leagueId, season, table);
    if (st) out.standings[leagueId] = st;

    const converted = apiMatches
      .map((m) => toMatch(m, { events, playerName, stadiumOf }))
      .sort((a, b) => String(a.date).localeCompare(String(b.date)));
    out.matches[leagueId] = { league: leagueId, season, matches: converted };
    for (const m of converted) out.ids.match[m.apiId] = { club: m.home.club, matchId: m.id };

    for (const tm of teams.values()) {
      out.ids.team[tm.id] = { club: tm.name, leagueId };
      const players = playersByTeam[tm.id] ?? [];
      const coach = coaches.find((c) => c.currentTeamId === tm.id);
      out.squads[tm.name] = { coach: coach ? fullNameOf(coach) : null, squad: players.map(toSquadRow), api: { teamId: tm.id, logoUrl: tm.logoUrl ?? null } };
      const slug = clubSlug(tm.name);
      if (coach) {
        // Ficha de entrenador con la forma de clubCoaches.json (coached: [[club, desde, hasta]]).
        out.coaches[slug] = {
          name: fullNameOf(coach),
          apiId: coach.id,
          ...(coach.dateOfBirth ? { born: coach.dateOfBirth } : {}),
          ...(coach.nationality ? { nationality: coach.nationality } : {}),
          ...(coach.licenseType ? { license: coach.licenseType } : {}),
          ...(coach.contractUntil ? { contractUntil: coach.contractUntil } : {}),
          coached: [[tm.name, null, null]],
          played: [],
        };
        out.ids.coach[coach.id] = { club: tm.name };
      }
      out.players[slug] = {};
      for (const p of players) {
        const name = fullNameOf(p);
        out.players[slug][playerSlug(name)] = toRealPlayer(p);
        out.ids.player[p.id] = { club: tm.name, name, pos: POS[p.position] ?? null };
      }
    }
  }
  return out;
};
