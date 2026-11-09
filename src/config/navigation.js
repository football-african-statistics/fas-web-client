/**
 * Versión de la navegación: "v2" (5 secciones, 2026-10-05) o "legacy" (la
 * anterior, copiada en components/organisms/legacy-nav/). Para volver a la
 * anterior: VITE_NAV=legacy en el entorno, o DEFAULT_NAV = "legacy".
 */
const DEFAULT_NAV = "v2";

export const NAV_VERSION = import.meta.env.VITE_NAV === "legacy" || import.meta.env.VITE_NAV === "v2" ? import.meta.env.VITE_NAV : DEFAULT_NAV;

/**
 * Barra de sección (SubNav, la segunda barra tipo pestañas) en la navegación
 * v2: oculta desde 2026-10-20, sustituida por las migas de pan
 * (molecules/Breadcrumbs). Para volver a mostrarla: VITE_SUBNAV=on en el
 * entorno, o DEFAULT_SUBNAV = true.
 */
const DEFAULT_SUBNAV = false;

export const SHOW_SUBNAV = import.meta.env.VITE_SUBNAV === "on" ? true : import.meta.env.VITE_SUBNAV === "off" ? false : DEFAULT_SUBNAV;
