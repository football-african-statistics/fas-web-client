/**
 * Helper de tests: hace que un `graphqlRequest` mockeado (vi.fn) responda según
 * el nombre de la operación del documento ("query Teams", "mutation MatchCreate"…).
 *
 *   mockGraphqlByOperation(graphqlRequest, {
 *     Teams: { teams: list([{ id: "t1", name: "Wydad" }]) },
 *     MatchCreate: (vars) => ({ matchCreate: { id: "m1", ...vars.input } }),
 *   });
 *
 * Las operaciones sin handler resuelven `{}` (la query queda sin datos y la UI
 * cae a su fallback), así cada test solo declara lo que le importa.
 */
const META = { page: 1, limit: 100, totalPages: 1, hasNextPage: false, hasPreviousPage: false };

/** Respuesta paginada estándar `{ items, meta }`. */
export const list = (items) => ({ items, meta: { ...META, total: items.length } });

/** Nombre de la operación de un documento GraphQL, o null. */
export const operationName = (query) => String(query ?? "").match(/\b(?:query|mutation|subscription)\s+(\w+)/)?.[1] ?? null;

export function mockGraphqlByOperation(graphqlRequest, handlers = {}) {
  const listOf = (op, key) => {
    const h = handlers[op];
    const data = typeof h === "function" ? h({ page: 1, limit: 1000 }) : h;
    return data?.[key]?.items ?? [];
  };
  graphqlRequest.mockImplementation((query, variables) => {
    const handler = handlers[operationName(query)];
    const data = typeof handler === "function" ? handler(variables ?? {}) : handler;
    return Promise.resolve(embedResponse(data ?? {}, { teams: listOf("Teams", "teams"), players: listOf("Players", "players") }));
  });
}

/** Read models con relaciones anidadas en la API real (ver `embed`). */
const NESTED = ["standings", "topScorers", "topAssists", "topMinutesPlayers", "cupBracket", "refereeMatchHistory"];

/** Aplica `embed` a los read models de una respuesta. */
export const embedResponse = (data, lists) => {
  if (!data || typeof data !== "object") return data;
  const out = { ...data };
  for (const k of NESTED) if (Array.isArray(out[k])) out[k] = embed(out[k], lists);
  return out;
};

/**
 * Añade a las filas de los read models las relaciones anidadas que devuelve la
 * API (`team`, `player`, `homeTeam`, `awayTeam`) a partir de sus ids y de las
 * listas de prueba. Así los tests siguen declarando solo ids.
 */
export const embed = (rows, { teams = [], players = [] } = {}) => {
  if (!Array.isArray(rows)) return rows;
  const team = (id) => teams.find((x) => x.id === id) ?? null;
  const player = (id) => players.find((x) => x.id === id) ?? null;
  return rows.map((r) => ({
    ...r,
    ...("teamId" in r && !("team" in r) ? { team: team(r.teamId) } : {}),
    ...("playerId" in r && !("player" in r) ? { player: player(r.playerId) } : {}),
    ...("homeTeamId" in r && !("homeTeam" in r) ? { homeTeam: team(r.homeTeamId) } : {}),
    ...("awayTeamId" in r && !("awayTeam" in r) ? { awayTeam: team(r.awayTeamId) } : {}),
  }));
};
