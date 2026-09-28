/**
 * Vínculo cliente entre una cuenta de auth (mock) y un jugador real de la API.
 *
 * El tipo `Player` del backend no tiene ningún campo que lo asocie a una
 * cuenta (no hay email/accountId) — no existe forma de "adivinar" cuál
 * jugador real corresponde a la sesión logueada. En su lugar, el usuario con
 * rol PLAYER elige manualmente su registro desde /player (lista real) y esa
 * elección se persiste aquí, por email, para que "Mi Panel" la use.
 */
import { createEntityLink } from "./entityLink";

const link = createEntityLink("fas.myPlayer");

/** Id del jugador real vinculado a este email, o null si no ha elegido ninguno. */
export const getLinkedPlayerId = link.get;

/** Vincula `playerId` como el jugador real de `email`. */
export const setLinkedPlayerId = link.set;

/** Quita el vínculo de `email` (para "cambiar de jugador"). */
export const clearLinkedPlayerId = link.clear;
