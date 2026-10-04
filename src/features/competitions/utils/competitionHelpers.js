/**
 * Helpers puros para mapear los read models de competiciones de la API
 * (competitions / stages / standings / cupBracket) al shape que esperan las
 * páginas públicas. Sin React: fáciles de testear.
 */

/**
 * Códigos base de las competiciones con página propia. La competición de cada
 * edición se registra con ese código o con un sufijo: "AFCON" o "AFCON-2025".
 */
export const COMPETITION_CODES = {
  AFCON: "AFCON",
  CAF_CL: "CAF-CL",
  CAF_CC: "CAF-CC",
  CHAN: "CHAN",
  WCQ: "WCQ",
};

/* Competiciones con página propia (por familia de código). */
const COMPETITION_PAGES = [
  [COMPETITION_CODES.AFCON, "/international/afcon"],
  [COMPETITION_CODES.CAF_CL, "/international/caf-cl"],
  [COMPETITION_CODES.CAF_CC, "/international/caf-conf"],
  [COMPETITION_CODES.CHAN, "/international/chan"],
  [COMPETITION_CODES.WCQ, "/international/wc-qualifiers"],
];

/** Ruta pública de una competición: su página propia o `/league/:id` (ligas y copas nacionales). */
export const competitionPath = (competition) =>
  COMPETITION_PAGES.find(([base]) => matchesCode(competition?.code, base))?.[1] ?? `/league/${competition?.id}`;

/** ¿`code` pertenece a la familia `base`? ("AFCON-2025" ∈ "AFCON"; "AFCONX" no). */
export const matchesCode = (code, base) => {
  const c = String(code ?? "").toUpperCase();
  const b = String(base ?? "").toUpperCase();
  return Boolean(b) && (c === b || c.startsWith(`${b}-`));
};

/**
 * Elige la edición a mostrar de una familia de competiciones: prefiere las
 * activas y, entre ellas, la creada más recientemente. null si no hay ninguna.
 */
export const pickCompetition = (competitions, base) => {
  const candidates = (competitions ?? []).filter((c) => matchesCode(c.code, base));
  if (candidates.length === 0) return null;
  return [...candidates].sort((a, b) => {
    if (Boolean(a.isActive) !== Boolean(b.isActive)) return a.isActive ? -1 : 1;
    return String(b.createdAt ?? "").localeCompare(String(a.createdAt ?? ""));
  })[0];
};

/** Fases de una competición, ordenadas por `sortOrder`. */
export const stagesOf = (stages, competitionId) =>
  (stages ?? [])
    .filter((s) => s.competitionId === competitionId)
    .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));

/**
 * Agrupa filas de standings por `group` (las fases ROUND_ROBIN no traen grupo
 * y quedan en un único bloque con letter null). Grupos ordenados A→Z y filas
 * por `position`.
 */
export const groupStandings = (rows) => {
  const byGroup = new Map();
  (rows ?? []).forEach((r) => {
    const key = r.group ?? null;
    if (!byGroup.has(key)) byGroup.set(key, []);
    byGroup.get(key).push(r);
  });
  return [...byGroup.entries()]
    .sort(([a], [b]) => String(a ?? "").localeCompare(String(b ?? "")))
    .map(([letter, teams]) => ({ letter, rows: [...teams].sort((x, y) => x.position - y.position) }));
};

/**
 * Ronda "actual" de un cuadro eliminatorio: la más avanzada que ya tiene algún
 * equipo asignado (las rondas futuras llegan vacías). Devuelve sus cruces
 * ordenados por `orderInRound`, o [] si el cuadro está vacío.
 */
export const currentRoundTies = (bracket) => {
  const withTeams = (bracket ?? []).filter((t) => t.homeTeamId || t.awayTeamId);
  if (withTeams.length === 0) return [];
  const round = Math.max(...withTeams.map((t) => t.round));
  return withTeams.filter((t) => t.round === round).sort((a, b) => a.orderInRound - b.orderInRound);
};

/** "+5" / "-3" / "0" para la diferencia de goles. */
export const signed = (n) => (n > 0 ? `+${n}` : String(n ?? 0));

/**
 * Fila de standings de la API → fila de la tabla completa de LeaguePage.
 * Zonas: las `promotionSpots` primeras en verde, las `relegationSpots` últimas
 * en rojo (descenso). La racha se pide aparte por equipo (teamForm), así que
 * `form` va vacío.
 */
export const toLeagueRow = (standing, { teamName, promotionSpots = 0, relegationSpots = 0, total = 0 } = {}) => {
  const releg = relegationSpots > 0 && standing.position > total - relegationSpots;
  const promo = standing.position <= promotionSpots;
  const gd = standing.goalDifference ?? standing.goalsFor - standing.goalsAgainst;
  return {
    id: standing.teamId,
    pos: standing.position,
    posV: promo ? "g" : releg ? "r" : "",
    logo: "⚽",
    bg: "var(--bg3)",
    name: teamName ?? "—",
    p: standing.played,
    w: standing.won,
    d: standing.drawn,
    l: standing.lost,
    lV: releg ? "r" : undefined,
    gf: standing.goalsFor,
    ga: standing.goalsAgainst,
    gd: signed(gd),
    gdV: gd > 0 ? "g" : gd < 0 ? "r" : "",
    form: [],
    pts: standing.points,
    ptsV: releg ? "red" : undefined,
    releg,
    dim: releg,
  };
};
