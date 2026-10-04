/**
 * Theme (dark/light) persistence and DOM sync — mirrors i18n/config.js:
 * the choice lives in localStorage and is reflected on <html> via a
 * `data-theme` attribute, which design-system.css keys off of.
 */

export const THEMES = { DARK: "dark", LIGHT: "light" };
export const DEFAULT_THEME = THEMES.DARK;

const STORAGE_KEY = "fas.theme";

export const getStoredTheme = () => {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored === THEMES.LIGHT || stored === THEMES.DARK ? stored : null;
  } catch {
    return null;
  }
};

export const getInitialTheme = () => getStoredTheme() || DEFAULT_THEME;

/** Reflect the active theme on <html data-theme="..."> for the CSS tokens. */
export const applyDocumentTheme = (theme) => {
  if (typeof document === "undefined") return;
  document.documentElement.setAttribute("data-theme", theme);
};

export const persistTheme = (theme) => {
  try {
    localStorage.setItem(STORAGE_KEY, theme);
  } catch {
    /* ignore quota / privacy-mode errors */
  }
};

// Keep <html> in sync as soon as this module loads, before the app renders
// (index.html also sets it inline to avoid a flash of the wrong theme).
applyDocumentTheme(getInitialTheme());
