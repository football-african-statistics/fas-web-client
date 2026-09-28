/**
 * Vínculo cliente entre una cuenta con rol REFEREE y su ficha real de árbitro
 * en la API (mismo enfoque que myPlayerLink: el backend no asocia árbitros a
 * cuentas, así que el árbitro elige su registro desde "Mi Panel").
 */
import { createEntityLink } from "./entityLink";

const link = createEntityLink("fas.myReferee");

/** Id del árbitro real vinculado a este email, o null. */
export const getLinkedRefereeId = link.get;

/** Vincula `refereeId` como el árbitro real de `email`. */
export const setLinkedRefereeId = link.set;

/** Quita el vínculo de `email`. */
export const clearLinkedRefereeId = link.clear;
