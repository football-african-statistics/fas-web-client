/**
 * Almacén del token de acceso para la API real (flujo Cognito).
 *
 * Mantiene el token en memoria (fuente de verdad para cada request) y lo
 * persiste en localStorage para sobrevivir recargas, siguiendo el patrón ya
 * usado por authSlice. Nota de seguridad: localStorage es accesible por JS y
 * por tanto vulnerable a XSS; si el backend lo soporta, considera mover los
 * tokens a cookies httpOnly. Centralizar aquí facilita ese cambio futuro.
 */

const STORAGE_KEY = "fas.auth.tokens";

let memoryTokens = null;

const read = () => {
  if (memoryTokens) return memoryTokens;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    memoryTokens = raw ? JSON.parse(raw) : null;
  } catch {
    memoryTokens = null;
  }
  return memoryTokens;
};

/** Guarda { accessToken, idToken, refreshToken }. */
export const setTokens = (tokens) => {
  memoryTokens = tokens ?? null;
  try {
    if (tokens) localStorage.setItem(STORAGE_KEY, JSON.stringify(tokens));
    else localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* ignore quota / privacy-mode errors */
  }
};

export const clearTokens = () => setTokens(null);

export const getAccessToken = () => read()?.accessToken ?? null;
/**
 * Devuelve el idToken. El backend FAS exige el idToken (no el accessToken) como
 * `Authorization: Bearer` en mutaciones protegidas: el accessToken de Cognito no
 * lleva el claim `custom:role`, así que con él toda escritura da "Forbidden
 * resource". El rol vive en el idToken.
 */
export const getIdToken = () => read()?.idToken ?? null;
export const getRefreshToken = () => read()?.refreshToken ?? null;
export const getTokens = () => read();

/**
 * Decodifica y devuelve los claims (payload) del idToken, o null si no hay
 * token o no es decodificable. El rol del usuario vive en el claim
 * `custom:role`; también trae `sub` y `email`. No verifica la firma (eso es
 * responsabilidad del backend en cada request); sirve solo para leer claims.
 */
export const getIdTokenClaims = () => {
  const token = getIdToken();
  if (!token) return null;
  try {
    const b64 = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const padded = b64 + "=".repeat((4 - (b64.length % 4)) % 4);
    const json = decodeURIComponent(
      atob(padded)
        .split("")
        .map((c) => "%" + c.charCodeAt(0).toString(16).padStart(2, "0"))
        .join(""),
    );
    return JSON.parse(json);
  } catch {
    return null;
  }
};

/**
 * Determina si el token está próximo a caducar (o ya caducó).
 * @param {number} skewSeconds - margen en segundos para renovar antes de que expire (default 120s = 2 min).
 */
export const isTokenExpiringSoon = (skewSeconds = 120) => {
  const claims = getIdTokenClaims();
  if (!claims || !claims.exp) return true;
  const now = Math.floor(Date.now() / 1000);
  return claims.exp - now <= skewSeconds;
};
