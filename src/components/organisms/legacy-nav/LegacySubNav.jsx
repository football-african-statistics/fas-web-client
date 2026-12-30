import { Link, useLocation } from "react-router-dom";
import Icon from "../../atoms/Icon";
import { useTranslation } from "react-i18next";

const Chevron = () => (
  <svg viewBox="0 0 10 6" fill="none">
    <path d="M1 1l4 4 4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
);

/** Secondary navigation bar — content sections (Explore). */
const LegacySubNav = () => {
  const { pathname } = useLocation();
  const { t } = useTranslation();
  const active = (prefix) => pathname === prefix || pathname.startsWith(prefix + "/");

  return (
    <div className="subnav">
      <div className="subnav-label">{t("nav.explore")}</div>
      <div className="subnav-items">
        <div className="subnav-item">
          <Link to="/abroad" className={`subnav-link ${active("/abroad") ? "active" : ""}`}>
            {t("nav.abroad")} <Chevron />
          </Link>
          <div className="dropdown" style={{ top: 40 }}>
            <Link to="/abroad" className="dd-item"><span className="dd-icon"><Icon name="🌍" size={16} /></span>{t("nav.allContinents")}</Link>
            <div className="dd-sep" />
            <Link to="/abroad/europe" className="dd-item"><span className="dd-icon"><Icon name="🇪🇺" size={16} /></span>{t("nav.europe")}</Link>
            <Link to="/abroad/asia" className="dd-item"><span className="dd-icon"><Icon name="🌏" size={16} /></span>{t("nav.asia")}</Link>
            <Link to="/abroad/north-america" className="dd-item"><span className="dd-icon"><Icon name="🌎" size={16} /></span>{t("nav.northAmerica")}</Link>
            <Link to="/abroad/south-america" className="dd-item"><span className="dd-icon"><Icon name="🌎" size={16} /></span>{t("nav.southAmerica")}</Link>
            <Link to="/abroad/australia" className="dd-item"><span className="dd-icon"><Icon name="🦘" size={16} /></span>{t("nav.australia")}</Link>
            <Link to="/abroad/antarctica" className="dd-item"><span className="dd-icon"><Icon name="🧊" size={16} /></span>{t("nav.antarctica")}</Link>
          </div>
        </div>

        <div className="subnav-divider" />

        <div className="subnav-item">
          <Link to="/transfers" className={`subnav-link ${active("/transfers") ? "active" : ""}`}>
            {t("nav.transfers")} <Chevron />
          </Link>
          <div className="dropdown" style={{ top: 40 }}>
            <Link to="/transfers" className="dd-item"><span className="dd-icon"><Icon name="🔄" size={16} /></span>{t("nav.allTransfers")}</Link>
            <div className="dd-sep" />
            <Link to="/transfers" className="dd-item"><span className="dd-icon"><Icon name="🗓" size={16} /></span>{t("nav.transferWindows")}</Link>
            <Link to="/transfers" className="dd-item"><span className="dd-icon"><Icon name="⚡" size={16} /></span>{t("nav.liveTransfer")}</Link>
          </div>
        </div>

        <div className="subnav-divider" />
        <div className="subnav-item">
          <Link to="/news" className={`subnav-link ${active("/news") ? "active" : ""}`}>{t("nav.news")}</Link>
        </div>
        <div className="subnav-divider" />
        <div className="subnav-item">
          <Link to="/national-teams" className={`subnav-link ${active("/national-teams") || active("/national-squad") ? "active" : ""}`}>{t("nav.nationalSquad")}</Link>
        </div>
        <div className="subnav-divider" />
        <div className="subnav-item">
          <Link to="/market-value" className={`subnav-link ${active("/market-value") ? "active" : ""}`}>{t("nav.marketValue")}</Link>
        </div>
      </div>
      <div style={{ marginLeft: "auto", fontSize: "var(--fs-2xs)", fontWeight: 700, letterSpacing: "1.2px", color: "var(--text3)", textTransform: "uppercase", flexShrink: 0, paddingLeft: 16, whiteSpace: "nowrap" }}>
        {t("nav.tagline")}
      </div>
    </div>
  );
};

export default LegacySubNav;
