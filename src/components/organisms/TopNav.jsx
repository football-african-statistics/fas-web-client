import { useState } from "react";
import PropTypes from "prop-types";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import ImageLogo from "../../assets/logo-fas-two.png";
import { useAuth } from "../../features/auth/hooks/useAuth";
import { homeForRole } from "../../features/auth/config/roles";
import LanguageSwitcher from "../atoms/LanguageSwitcher";
import ThemeSwitcher from "../atoms/ThemeSwitcher";
import NotificationBell from "../../features/realtime/components/NotificationBell";
import FavoritesLink from "../../features/favorites/components/FavoritesLink";
import { NAV_SECTIONS, sectionOf } from "./navSections";
import Icon from "../atoms/Icon";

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
MenuIcon.propTypes = { open: PropTypes.bool };

const DropItem = ({ to, icon, title, sub, child = false }) => (
  <Link to={to} className={`dd-item${child ? " dd-child" : ""}`}>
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
DropItem.propTypes = { to: PropTypes.string.isRequired, icon: PropTypes.string, title: PropTypes.string.isRequired, sub: PropTypes.string, child: PropTypes.bool };

/**
 * Barra principal en 5 secciones (navSections.js): Competiciones (desplegable
 * grande en 3 columnas: ligas nacionales, selecciones y clubes), Equipos,
 * Jugadores y Datos; y botones directos (sin desplegable): Traspasos, Valor de
 * mercado, Noticias y FAS TV. A la derecha, el buscador, notificaciones,
 * tema, idioma, Membresía (botón) y Entrar / Mi panel. Entre 1280 y 1536 px
 * el buscador se reduce a un botón 🔍 que abre el campo debajo, para que
 * quepan todos los botones de la barra. Soporte, FAQ y
 * Términos van en el pie.
 *
 * Escritorio: desplegables al pasar el ratón (CSS del design system).
 * Tablet/móvil (<= 1279px): el botón hamburguesa abre un cajón; en él, cada
 * sección es un acordeón (tocarla despliega sus opciones en vez de navegar).
 * La navegación anterior está en legacy-nav/ (ver config/navigation.js).
 */
const TopNav = () => {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { isAuthenticated, user } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [openSection, setOpenSection] = useState(null);
  const [query, setQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const current = sectionOf(pathname);

  const submitSearch = (e) => {
    e.preventDefault();
    navigate(query.trim() ? `/search?q=${encodeURIComponent(query.trim())}` : "/search");
    setMenuOpen(false);
    setSearchOpen(false);
  };

  const isMobile = () =>
    typeof window !== "undefined" && window.matchMedia("(max-width: 1279px)").matches;

  // En móvil, una sección con desplegable abre su acordeón en vez de navegar.
  const handleSection = (key) => (e) => {
    if (isMobile()) {
      e.preventDefault();
      e.stopPropagation();
      setOpenSection((cur) => (cur === key ? null : key));
    }
  };
  // Cierra el cajón al pulsar cualquier enlace de navegación.
  const closeOnNavigate = (e) => {
    if (e.target.closest("a")) {
      setMenuOpen(false);
      setOpenSection(null);
    }
  };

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
          {NAV_SECTIONS.map((s) => {
            const mega = s.groups.length > 1;
            if (!s.groups.length) {
              return (
                <div key={s.id} className="nav-item">
                  <Link to={s.to} className={`nav-link ${current === s.id ? "active" : ""}`}>{t(s.labelKey)}</Link>
                </div>
              );
            }
            return (
              <div key={s.id} className={`nav-item${openSection === s.id ? " open" : ""}`}>
                <Link to={s.to} className={`nav-link ${current === s.id ? "active" : ""}`} onClick={handleSection(s.id)}>
                  {t(s.labelKey)} <Chevron />
                </Link>
                <div className={`dropdown${mega ? " dd-mega" : ""}`} style={mega ? undefined : { minWidth: 260 }}>
                  <div className={mega ? "dd-cols" : undefined}>
                    {s.groups.map((g, gi) => (
                      <div key={g.titleKey ?? gi} className={mega ? "dd-col" : undefined}>
                        {g.titleKey && <div className="dd-head">{t(g.titleKey)}</div>}
                        {g.items.map((it) => (it.headKey
                          ? <div key={it.headKey} className="dd-subhead">{t(it.headKey)}</div>
                          : <DropItem key={it.to} to={it.to} icon={it.icon} title={t(it.labelKey)} sub={it.subKey ? t(it.subKey) : undefined} child={it.child} />))}
                      </div>
                    ))}
                  </div>
                  {s.footer && (
                    <>
                      <div className="dd-sep" />
                      <Link to={s.footer.to} className="dd-item dd-all">{t(s.footer.labelKey)} →</Link>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <div className="nav-actions">
          <div className="nav-search-box">
            <form onSubmit={submitSearch} role="search" className="nav-search-form">
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t("nav2.searchPlaceholder", "Search players, clubs, competitions…")}
                aria-label={t("topnav.search", "Search")}
                className="nav-search"
              />
            </form>
            <button type="button" className="nav-search-btn" aria-label={t("topnav.openSearch", "Open search")} aria-expanded={searchOpen} onClick={() => setSearchOpen((o) => !o)}><Icon name="search" size={18} /></button>
            {searchOpen && (
              <form onSubmit={submitSearch} role="search" className="nav-search-pop">
                <input
                  type="search"
                  autoFocus
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Escape") setSearchOpen(false); }}
                  placeholder={t("nav2.searchPlaceholder", "Search players, clubs, competitions…")}
                  aria-label={t("topnav.search", "Search")}
                  className="nav-search"
                />
              </form>
            )}
          </div>
          <FavoritesLink />
          <NotificationBell />
          <ThemeSwitcher />
          <LanguageSwitcher />
          <Link to="/membership" className="btn-sub" style={{ textDecoration: "none" }}>{t("topnav.membership")}</Link>
          {isAuthenticated ? (
            <Link to={homeForRole(user.role)} className="btn-login" style={{ textDecoration: "none" }}>
              {t("topnav.myDashboard")}
            </Link>
          ) : (
            <Link to="/login" className="btn-login" style={{ textDecoration: "none" }}>{t("topnav.login")}</Link>
          )}
        </div>
      </div>
    </nav>
  );
};

export default TopNav;
