import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";

const footerLinks = [
  { key: "topnav.home", path: "/" },
  { key: "topnav.membership", path: "/membership" },
  { key: "nav.transfers", path: "/transfers" },
  { key: "nav.news", path: "/news" },
  { key: "topnav.support", path: "/support" },
  { key: "topnav.faq", path: "/faq" },
  { key: "topnav.terms", path: "/terms" },
];

/** Global footer — FAS mockup style. */
const LegacyFooter = () => {
  const { t } = useTranslation();
  return (
    <footer className="fas-footer">
      <div className="f-logo">
        FAS<span>·</span>AF
      </div>
      <div style={{ fontSize: "var(--fs-sm)", color: "var(--text3)", maxWidth: 520, margin: "0 auto" }}>
        {t("footer.tagline")}
      </div>
      <div className="f-links">
        {footerLinks.map((link) => (
          <Link key={link.key} to={link.path} className="f-link">
            {t(link.key)}
          </Link>
        ))}
      </div>
    </footer>
  );
};

export default LegacyFooter;
