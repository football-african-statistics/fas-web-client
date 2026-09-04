import PropTypes from "prop-types";
import { useTranslation } from "react-i18next";
import { useTheme } from "../../hooks/useTheme";

const SunIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" width="14" height="14" aria-hidden="true">
    <circle cx="12" cy="12" r="4" stroke="currentColor" strokeWidth="2" />
    <path
      d="M12 2v2.5M12 19.5V22M4.2 4.2l1.8 1.8M18 18l1.8 1.8M2 12h2.5M19.5 12H22M4.2 19.8l1.8-1.8M18 6l1.8-1.8"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
    />
  </svg>
);

const MoonIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" width="14" height="14" aria-hidden="true">
    <path
      d="M20 14.5A8.5 8.5 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5Z"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinejoin="round"
    />
  </svg>
);

/**
 * Always-visible dark/light toggle, sibling of LanguageSwitcher in the nav.
 * Reads/writes the active theme through useTheme (Redux + localStorage +
 * <html data-theme>), which design-system.css keys its tokens off of.
 */
const ThemeSwitcher = ({ className = "" }) => {
  const { t } = useTranslation();
  const { isDark, toggleTheme } = useTheme();
  const label = isDark
    ? t("theme.toggleToLight", "Switch to light mode")
    : t("theme.toggleToDark", "Switch to dark mode");

  return (
    <button
      type="button"
      className={`theme-switcher ${className}`.trim()}
      aria-label={label}
      title={label}
      onClick={toggleTheme}
    >
      {isDark ? <SunIcon /> : <MoonIcon />}
    </button>
  );
};

ThemeSwitcher.propTypes = {
  className: PropTypes.string,
};

export default ThemeSwitcher;
