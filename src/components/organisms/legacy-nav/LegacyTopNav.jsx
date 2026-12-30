import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import Icon from "../../atoms/Icon";
import { useTranslation } from "react-i18next";
import ImageLogo from "../../../assets/logo-fas-two.png";
import { useAuth } from "../../../features/auth/hooks/useAuth";
import { homeForRole } from "../../../features/auth/config/roles";
import LanguageSwitcher from "../../atoms/LanguageSwitcher";
import ThemeSwitcher from "../../atoms/ThemeSwitcher";
import NotificationBell from "../../../features/realtime/components/NotificationBell";

/** Chevron used in nav links with dropdowns. */
const Chevron = () => (
  <svg viewBox="0 0 10 6" fill="none">
    <path d="M1 1l4 4 4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
);

/** Hamburger / close icon for the mobile menu toggle. */
const MenuIcon = ({ open }) => (
  <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
    {open ? (
      <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    ) : (
      <path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    )}
  </svg>
);

const DropItem = ({ to, icon, title, sub }) => (
  <Link to={to} className="dd-item">
    <span className="dd-icon">{typeof icon === "string" ? <Icon name={icon} size={18} /> : icon}</span>
    {sub ? (
      <div>
        <div style={{ fontWeight: 700 }}>{title}</div>
        <div style={{ fontSize: "var(--fs-xs)", color: "var(--text3)" }}>{sub}</div>
      </div>
    ) : (
      title
    )}
  </Link>
);

/**
 * Primary navigation bar — matches the FAS mockup.
 *
 * Desktop: hover dropdowns driven by the design-system CSS.
 * Tablet/mobile (<= 1024px): a hamburger toggles a drawer (`.nav-collapse`,
 * `display:contents` on desktop so it doesn't affect that layout). Inside the
 * drawer, sections with a dropdown act as accordions — tapping the top-level
 * link expands its sub-items instead of navigating (`openSection` state).
 */
const LegacyTopNav = () => {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { isAuthenticated, user } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [openSection, setOpenSection] = useState(null);
  const [query, setQuery] = useState("");

  const submitSearch = (e) => {
    e.preventDefault();
    navigate(query.trim() ? `/search?q=${encodeURIComponent(query.trim())}` : "/search");
    setMenuOpen(false);
  };

  const isActive = (prefix, exact = false) =>
    exact ? pathname === prefix : pathname === prefix || pathname.startsWith(prefix + "/");
  const isMobile = () =>
    typeof window !== "undefined" && window.matchMedia("(max-width: 1024px)").matches;

  // On mobile, a section with a dropdown toggles its accordion instead of
  // navigating; stopPropagation keeps the drawer open. On desktop it navigates.
  const handleSection = (key) => (e) => {
    if (isMobile()) {
      e.preventDefault();
      e.stopPropagation();
      setOpenSection((cur) => (cur === key ? null : key));
    }
  };
  // Closes the drawer when any real navigation link inside it is tapped.
  const closeOnNavigate = (e) => {
    if (e.target.closest("a")) {
      setMenuOpen(false);
      setOpenSection(null);
    }
  };
  const itemClass = (key) => `nav-item${openSection === key ? " open" : ""}`;

  return (
    <nav className={`fas-nav${menuOpen ? " open" : ""}`}>
      <Link to="/" className="nav-logo" onClick={() => setMenuOpen(false)}>
        <img className="w-16 h-12" src={ImageLogo} alt="FAS" />
      </Link>

      <button
        type="button"
        className="fas-nav-toggle"
        aria-label={menuOpen ? t("topnav.closeMenu", "Close menu") : t("topnav.openMenu", "Open menu")}
        aria-expanded={menuOpen}
        onClick={() => setMenuOpen((o) => !o)}
      >
        <MenuIcon open={menuOpen} />
      </button>

      <div className="nav-collapse" onClick={closeOnNavigate}>
        <div className="nav-items">
          {/* Home + Browse platform */}
          <div className={itemClass("home")}>
            <Link
              to="/"
              className={`nav-link ${isActive("/", true) ? "active" : ""}`}
              onClick={handleSection("home")}
            >
              {t("topnav.home")} <Chevron />
            </Link>
            <div className="dropdown" style={{ minWidth: 260 }}>
              <div style={{ padding: "8px 16px 4px", fontSize: "var(--fs-2xs)", fontWeight: 800, letterSpacing: ".8px", textTransform: "uppercase", color: "var(--text3)" }}>
                {t("nav.browse")}
              </div>
              <DropItem to="/" icon="🌍" title={t("nav.countriesTitle")} sub={t("nav.countriesSub")} />
              <div className="dd-sep" />
              <DropItem to="/leagues" icon="📋" title={t("nav.leaguesTitle")} sub={t("nav.leaguesSub")} />
              <DropItem to="/club" icon="🏟" title={t("nav.clubsTitle")} sub={t("nav.clubsSub")} />
              <DropItem to="/player" icon="👤" title={t("nav.playersTitle")} sub={t("nav.playersSub")} />
              <div className="dd-sep" />
              <DropItem to="/coaches" icon="🧑‍💼" title={t("nav.coachesTitle")} sub={t("nav.coachesSub")} />
              <DropItem to="/referees" icon="🟨" title={t("nav.refereesTitle")} sub={t("nav.refereesSub")} />
              <DropItem to="/agents" icon="🤝" title={t("nav.agentsTitle")} sub={t("nav.agentsSub")} />
              <div className="dd-sep" />
              <DropItem to="/matches" icon="📅" title={t("nav.matchesTitle", "Match Center")} sub={t("nav.matchesSub", "Fixtures & results")} />
              <DropItem to="/stats" icon="📈" title={t("nav.statsTitle", "Statistics")} sub={t("nav.statsSub", "Continental leaderboards")} />
              <DropItem to="/compare" icon="⚖️" title={t("nav.compareTitle", "Compare")} sub={t("nav.compareSub", "Player comparison")} />
              <DropItem to="/women" icon="⚽" title={t("nav.womenTitle", "Women's Football")} sub={t("nav.womenSub", "Leagues & players")} />
              <DropItem to="/academies" icon="🎓" title={t("nav.academiesTitle")} sub={t("nav.academiesSub")} />
            </div>
          </div>

          {/* International Competitions */}
          <div className={itemClass("international")}>
            <Link
              to="/international"
              className={`nav-link ${isActive("/international") ? "active" : ""}`}
              onClick={handleSection("international")}
            >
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
              <DropItem to="/international/afcon-q" icon="📋" title={t("nav.afconQ")} />
              <DropItem to="/international/wafcon" icon="👩" title={t("nav.wafcon")} />
            </div>
          </div>

          {/* Club International */}
          <div className={itemClass("clubIntl")}>
            <Link
              to="/club-international"
              className={`nav-link ${isActive("/club-international") ? "active" : ""}`}
              onClick={handleSection("clubIntl")}
            >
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
            <Link to="/fas-tv" className={`nav-link ${isActive("/fas-tv") ? "active" : ""}`}>
              {t("topnav.fastv", "FAS TV")}
            </Link>
          </div>

          <div className="nav-item">
            <Link to="/membership" className={`nav-link ${isActive("/membership") ? "active" : ""}`}>
              {t("topnav.membership")}
            </Link>
          </div>

          {/* Support */}
          <div className={itemClass("support")}>
            <Link
              to="/support"
              className={`nav-link ${isActive("/support") ? "active" : ""}`}
              onClick={handleSection("support")}
            >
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
          <form onSubmit={submitSearch} role="search" style={{ display: "flex", alignItems: "center" }}>
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t("topnav.search", "Search…")}
              aria-label={t("topnav.search", "Search")}
              style={{ width: 130, padding: "6px 10px", borderRadius: 8, border: "1px solid var(--border)", background: "var(--card2)", color: "var(--text)", fontSize: 12 }}
            />
          </form>
          <NotificationBell />
          <ThemeSwitcher />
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
      </div>
    </nav>
  );
};

export default LegacyTopNav;
