/**
 * Vínculo cliente entre una cuenta de auth (mock) y un jugador real de la API.
 *
 * El tipo `Player` del backend no tiene ningún campo que lo asocie a una
 * cuenta (no hay email/accountId) — no existe forma de "adivinar" cuál
 * jugador real corresponde a la sesión logueada. En su lugar, el usuario con
 * rol PLAYER elige manualmente su registro desde /player (lista real) y esa
 * elección se persiste aquí, por email, para que "Mi Panel" la use.
 */

const STORAGE_KEY = "fas.myPlayer";

const readMap = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
};

const writeMap = (map) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(map));
  } catch {
    /* ignore quota / privacy-mode errors */
  }
};

/** Id del jugador real vinculado a este email, o null si no ha elegido ninguno. */
export const getLinkedPlayerId = (email) => (email ? readMap()[email] ?? null : null);

/** Vincula `playerId` como el jugador real de `email`. */
export const setLinkedPlayerId = (email, playerId) => {
  if (!email) return;
  writeMap({ ...readMap(), [email]: playerId });
};

/** Quita el vínculo de `email` (para "cambiar de jugador"). */
export const clearLinkedPlayerId = (email) => {
  if (!email) return;
  const map = readMap();
  delete map[email];
  writeMap(map);
};
