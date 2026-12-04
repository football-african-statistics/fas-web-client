/**
 * Cliente GraphQL minimalista basado en fetch (sin dependencias extra).
 *
 * - Apunta a API_URL (VITE_API_URL).
 * - Inyecta el idToken como Bearer cuando `auth` es true (mutaciones protegidas).
 *   El backend exige el idToken, no el accessToken (ver authToken.getIdToken).
 * - Maneja automáticamente la renovación preventiva y reactiva de tokens via Refresh Token.
 * - Lanza un GraphQLError con los mensajes del servidor si la respuesta los trae.
 */
import { API_URL } from "./env";
import { reportApi } from "./apiStatus";
import {
  getIdToken,
  getRefreshToken,
  getIdTokenClaims,
  isTokenExpiringSoon,
  setTokens,
  clearTokens,
} from "./authToken";

export class GraphQLError extends Error {
  constructor(message, { errors, status } = {}) {
    super(message);
    this.name = "GraphQLError";
    this.errors = errors;
    this.status = status;
  }
}

let inFlightRefresh = null;

const REFRESH_MUTATION = `
  mutation RefreshToken($input: RefreshTokenInput!) {
    refreshToken(input: $input) {
      accessToken
      idToken
      refreshToken
    }
  }
`;

async function executeRefreshToken() {
  const refreshToken = getRefreshToken();
  const claims = getIdTokenClaims();
  const email = claims?.email;
  // Cognito calcula el SECRET_HASH con el Username real (`sub`), que en este
  // pool es un UUID y no coincide con el email del claim.
  const username = claims?.['cognito:username'] ?? claims?.sub;

  if (!refreshToken || !email) {
    clearTokens();
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("fas:auth:expired"));
    }
    throw new Error("No hay refresh token o credenciales para renovar la sesión");
  }

  try {
    const res = await fetch(API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        query: REFRESH_MUTATION,
        variables: { input: { email, refreshToken, ...(username ? { username } : {}) } },
      }),
    });

    const payload = await res.json().catch(() => null);
    const newTokens = payload?.data?.refreshToken;

    if (newTokens?.idToken) {
      setTokens({
        accessToken: newTokens.accessToken,
        idToken: newTokens.idToken,
        refreshToken: newTokens.refreshToken || refreshToken,
      });
      return newTokens;
    } else {
      clearTokens();
      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("fas:auth:expired"));
      }
      throw new Error(payload?.errors?.[0]?.message || "Error al refrescar token");
    }
  } catch (err) {
    clearTokens();
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("fas:auth:expired"));
    }
    throw err;
  }
}

async function ensureFreshTokens() {
  if (!isTokenExpiringSoon()) return;
  if (!getRefreshToken() || !getIdToken()) return;

  if (!inFlightRefresh) {
    inFlightRefresh = executeRefreshToken().finally(() => {
      inFlightRefresh = null;
    });
  }
  return inFlightRefresh;
}

function isAuthError(res, payload) {
  if (res.status === 401) return true;
  if (payload?.errors?.length) {
    return payload.errors.some((err) => {
      const msg = (err.message || "").toLowerCase();
      const code = err.extensions?.code;
      return (
        code === "UNAUTHENTICATED" ||
        code === "UNAUTHORIZED" ||
        msg.includes("unauthorized") ||
        msg.includes("jwt expired") ||
        msg.includes("token expired")
      );
    });
  }
  return false;
}

/**
 * Ejecuta una operación GraphQL.
 * @param {string} query - documento GraphQL (query o mutation).
 * @param {object} [variables] - variables de la operación.
 * @param {{ auth?: boolean, signal?: AbortSignal, skipRefresh?: boolean, retryOnAuthError?: boolean }} [options]
 * @returns {Promise<object>} el objeto `data` de la respuesta.
 */
export async function graphqlRequest(query, variables = {}, options = {}) {
  const { auth = false, signal, skipRefresh = false, retryOnAuthError = true } = options;

  if (auth && !skipRefresh) {
    try {
      await ensureFreshTokens();
    } catch (refreshErr) {
      throw new GraphQLError(`Sesión expirada: ${refreshErr.message}`, { status: 401 });
    }
  }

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
    if (networkErr?.name !== "AbortError") reportApi(false);
    throw new GraphQLError(`Error de red al contactar la API: ${networkErr.message}`, {
      status: 0,
    });
  }

  // El servidor responde (aunque sea con un error de la consulta), salvo un 5xx.
  reportApi(res.status < 500);

  let payload = null;
  try {
    payload = await res.json();
  } catch {
    /* respuesta no-JSON */
  }

  // Si recibimos 401 o error de autenticación y tenemos refresh token, intentar renovar y reintentar una vez
  if (auth && retryOnAuthError && !skipRefresh && isAuthError(res, payload) && getRefreshToken()) {
    try {
      if (!inFlightRefresh) {
        inFlightRefresh = executeRefreshToken().finally(() => {
          inFlightRefresh = null;
        });
      }
      await inFlightRefresh;
      return graphqlRequest(query, variables, {
        ...options,
        retryOnAuthError: false,
      });
    } catch {
      // Si el refresh falla, continuamos con el error normal
    }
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
