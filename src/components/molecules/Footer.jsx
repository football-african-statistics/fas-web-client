import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { NAV_SECTIONS } from "../organisms/navSections";

/** Enlaces de ayuda y legales (salieron de la barra principal). */
const footerLinks = [
  { key: "topnav.membership", path: "/membership" },
  { key: "nav2.supportContact", path: "/support" },
  { key: "topnav.faq", path: "/faq" },
  { key: "topnav.terms", path: "/terms" },
];

/**
 * Pie global: las 5 secciones de la navegación y los enlaces de ayuda y
 * legales (Membresía, Soporte y contacto, FAQ, Términos). El pie anterior
 * está en organisms/legacy-nav/.
 */
const Footer = () => {
  const { t } = useTranslation();
  return (
    <footer className="fas-footer">
      <div className="f-logo">
        FAS<span>·</span>AF
      </div>
      <div style={{ fontSize: "var(--fs-sm)", color: "var(--text3)", maxWidth: 520, margin: "0 auto" }}>
        {t("footer.tagline")}
      </div>
      <nav className="f-links" aria-label={t("nav2.sections", "Sections")}>
        {NAV_SECTIONS.map((s) => (
          <Link key={s.id} to={s.to} className="f-link">{t(s.labelKey)}</Link>
        ))}
      </nav>
      <nav className="f-links" aria-label={t("nav2.help", "Help")}>
        {footerLinks.map((link) => (
          <Link key={link.key} to={link.path} className="f-link">
            {t(link.key)}
          </Link>
        ))}
      </nav>
    </footer>
  );
};

export default Footer;
