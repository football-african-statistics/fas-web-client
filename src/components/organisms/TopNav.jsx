import { Link, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import ImageLogo from "../../assets/logo-fas-two.png";
import { useAuth } from "../../features/auth/hooks/useAuth";
import { homeForRole } from "../../features/auth/config/roles";
import LanguageSwitcher from "../atoms/LanguageSwitcher";

/** Chevron used in nav links with dropdowns. */
const Chevron = () => (
  <svg viewBox="0 0 10 6" fill="none">
    <path d="M1 1l4 4 4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
);

const DropItem = ({ to, icon, title, sub }) => (
  <Link to={to} className="dd-item">
    <span className="dd-icon">{icon}</span>
    {sub ? (
      <div>
        <div style={{ fontWeight: 700 }}>{title}</div>
        <div style={{ fontSize: 10, color: "var(--text3)" }}>{sub}</div>
      </div>
    ) : (
      title
    )}
  </Link>
);

/**
 * Primary navigation bar — matches the FAS mockup. Hover dropdowns are driven
 * by the ported design-system CSS (.nav-item:hover .dropdown).
 */
const TopNav = () => {
  const { pathname } = useLocation();
  const { t } = useTranslation();
  const { isAuthenticated, user } = useAuth();
  const isActive = (prefix, exact = false) =>
    exact ? pathname === prefix : pathname === prefix || pathname.startsWith(prefix + "/");

  return (
    <nav className="fas-nav">
      <Link to="/" className="nav-logo">
        <img className="w-16 h-12" src={ImageLogo} alt="FAS" />
        {/* FAS<span>·</span>AF */}
      </Link>

      <div className="nav-items">
        {/* Home + Browse platform */}
        <div className="nav-item">
          <Link to="/" className={`nav-link ${isActive("/", true) ? "active" : ""}`}>
            {t("topnav.home")} <Chevron />
          </Link>
          <div className="dropdown" style={{ minWidth: 260 }}>
            <div style={{ padding: "8px 16px 4px", fontSize: 9, fontWeight: 800, letterSpacing: ".8px", textTransform: "uppercase", color: "var(--text3)" }}>
              {t("nav.browse")}
            </div>
            <DropItem to="/" icon="🌍" title={t("nav.countriesTitle")} sub={t("nav.countriesSub")} />
            <div className="dd-sep" />
            <DropItem to="/league" icon="📋" title={t("nav.leaguesTitle")} sub={t("nav.leaguesSub")} />
            <DropItem to="/club" icon="🏟" title={t("nav.clubsTitle")} sub={t("nav.clubsSub")} />
            <DropItem to="/player" icon="👤" title={t("nav.playersTitle")} sub={t("nav.playersSub")} />
            <div className="dd-sep" />
            <DropItem to="/coach" icon="🧑‍💼" title={t("nav.coachesTitle")} sub={t("nav.coachesSub")} />
            <DropItem to="/country" icon="🏅" title={t("nav.refereesTitle")} sub={t("nav.refereesSub")} />
            <DropItem to="/academies" icon="🎓" title={t("nav.academiesTitle")} sub={t("nav.academiesSub")} />
            <DropItem to="/market-value" icon="🤝" title={t("nav.agentsTitle")} sub={t("nav.agentsSub")} />
          </div>
        </div>

        {/* International Competitions */}
        <div className="nav-item">
          <Link to="/international" className={`nav-link ${isActive("/international") ? "active" : ""}`}>
            {t("topnav.international")} <Chevron />
          </Link>
          <div className="dropdown">
            <DropItem to="/international" icon="🌍" title={t("nav.allIntl")} />
            <div className="dd-sep" />
            <DropItem to="/international/afcon" icon="🏆" title={t("nav.afcon")} />
            <DropItem to="/international/caf-cl" icon="⭐" title={t("nav.cafCl")} />
            <DropItem to="/international/caf-conf" icon="🌐" title={t("nav.cafConf")} />
            <DropItem to="/international/chan" icon="🎖" title={t("nav.chan")} />
            <DropItem to="/international/wc-qualifiers" icon="🌏" title={t("nav.wcQualifiers")} />
          </div>
        </div>

        {/* Club International */}
        <div className="nav-item">
          <Link to="/club-international" className={`nav-link ${isActive("/club-international") ? "active" : ""}`}>
            {t("topnav.clubIntl")} <Chevron />
          </Link>
          <div className="dropdown">
            <DropItem to="/club-international" icon="🏟" title={t("nav.allClub")} />
            <div className="dd-sep" />
            <DropItem to="/international/caf-cl" icon="⭐" title={t("nav.cafCl")} />
            <DropItem to="/international/caf-conf" icon="🥈" title={t("nav.cafConf")} />
            <DropItem to="/club-international" icon="🏅" title={t("nav.cafSuperCup")} />
          </div>
        </div>

        <div className="nav-item">
          <Link to="/membership" className={`nav-link ${isActive("/membership") ? "active" : ""}`}>
            {t("topnav.membership")}
          </Link>
        </div>

        <div className="nav-item">
          <Link to="/support" className={`nav-link ${isActive("/support") ? "active" : ""}`}>
            {t("topnav.support")} <Chevron />
          </Link>
          <div className="dropdown">
            <DropItem to="/support" icon="🛟" title={t("nav.helpCenter")} />
            <DropItem to="/support" icon="✉️" title={t("nav.contactUs")} />
            <DropItem to="/faq" icon="❓" title={t("topnav.faq")} />
          </div>
        </div>

        <div className="nav-item">
          <Link to="/faq" className={`nav-link ${isActive("/faq") ? "active" : ""}`}>
            {t("topnav.faq")}
          </Link>
        </div>

        <div className="nav-item">
          <Link to="/terms" className={`nav-link ${isActive("/terms") ? "active" : ""}`}>
            {t("topnav.terms")}
          </Link>
        </div>
      </div>

      <div className="nav-actions">
        <LanguageSwitcher />
        {isAuthenticated ? (
          <Link to={homeForRole(user.role)} className="btn-sub" style={{ textDecoration: "none" }}>
            {t("topnav.myDashboard")}
          </Link>
        ) : (
          <>
            <Link to="/login" className="btn-login" style={{ textDecoration: "none" }}>{t("topnav.login")}</Link>
            <button className="btn-sub">{t("topnav.subscribe")}</button>
          </>
        )}
      </div>
    </nav>
  );
};

export default TopNav;
