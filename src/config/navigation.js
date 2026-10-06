/**
 * Versión de la navegación: "v2" (5 secciones, 2026-10-05) o "legacy" (la
 * anterior, copiada en components/organisms/legacy-nav/). Para volver a la
 * anterior: VITE_NAV=legacy en el entorno, o DEFAULT_NAV = "legacy".
 */
const DEFAULT_NAV = "v2";

export const NAV_VERSION = import.meta.env.VITE_NAV === "legacy" || import.meta.env.VITE_NAV === "v2" ? import.meta.env.VITE_NAV : DEFAULT_NAV;
