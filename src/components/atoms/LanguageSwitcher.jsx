import PropTypes from "prop-types";
import { useTranslation } from "react-i18next";
import { SUPPORTED_LANGUAGES, DEFAULT_LANGUAGE } from "../../i18n/config";

/**
 * Always-visible language selector. Reads/writes the active language through
 * i18next; the choice is persisted to localStorage and the document direction
 * (LTR/RTL) is updated automatically by the i18n config.
 */
const LanguageSwitcher = ({ className = "" }) => {
  const { i18n, t } = useTranslation();
  const current =
    SUPPORTED_LANGUAGES.find((l) => l.code === i18n.resolvedLanguage)?.code ||
    SUPPORTED_LANGUAGES.find((l) => l.code === i18n.language)?.code ||
    DEFAULT_LANGUAGE;

  return (
    <select
      className={`lang-switcher ${className}`.trim()}
      aria-label={t("language")}
      value={current}
      onChange={(e) => i18n.changeLanguage(e.target.value)}
    >
      {SUPPORTED_LANGUAGES.map((l) => (
        <option key={l.code} value={l.code}>{l.flag} {l.label}</option>
      ))}
    </select>
  );
};

LanguageSwitcher.propTypes = {
  className: PropTypes.string,
};

export default LanguageSwitcher;
