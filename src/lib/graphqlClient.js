/**
 * Cliente GraphQL minimalista basado en fetch (sin dependencias extra).
 *
 * - Apunta a API_URL (VITE_API_URL).
 * - Inyecta el idToken como Bearer cuando `auth` es true (mutaciones protegidas).
 *   El backend exige el idToken, no el accessToken (ver authToken.getIdToken).
 * - Lanza un GraphQLError con los mensajes del servidor si la respuesta los trae.
 */
import { API_URL } from "./env";
import { getIdToken } from "./authToken";

export class GraphQLError extends Error {
  constructor(message, { errors, status } = {}) {
    super(message);
    this.name = "GraphQLError";
    this.errors = errors;
    this.status = status;
  }
}

/**
 * Ejecuta una operación GraphQL.
 * @param {string} query - documento GraphQL (query o mutation).
 * @param {object} [variables] - variables de la operación.
 * @param {{ auth?: boolean, signal?: AbortSignal }} [options]
 * @returns {Promise<object>} el objeto `data` de la respuesta.
 */
export async function graphqlRequest(query, variables = {}, options = {}) {
  const { auth = false, signal } = options;

  const headers = { "Content-Type": "application/json" };
  if (auth) {
    const token = getIdToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }

  let res;
  try {
    res = await fetch(API_URL, {
      method: "POST",
      headers,
      body: JSON.stringify({ query, variables }),
      signal,
    });
  } catch (networkErr) {
    throw new GraphQLError(`Error de red al contactar la API: ${networkErr.message}`, {
      status: 0,
    });
  }

  let payload = null;
  try {
    payload = await res.json();
  } catch {
    /* respuesta no-JSON */
  }

  if (payload?.errors?.length) {
    throw new GraphQLError(payload.errors[0]?.message ?? "Error de GraphQL", {
      errors: payload.errors,
      status: res.status,
    });
  }

  if (!res.ok) {
    throw new GraphQLError(`HTTP ${res.status} ${res.statusText}`, { status: res.status });
  }

  return payload?.data ?? {};
}
