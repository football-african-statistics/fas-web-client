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
  graphqlRequest.mockImplementation((query, variables) => {
    const handler = handlers[operationName(query)];
    const data = typeof handler === "function" ? handler(variables ?? {}) : handler;
    return Promise.resolve(data ?? {});
  });
}
