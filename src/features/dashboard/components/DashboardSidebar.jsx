import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useAuth } from "../../auth/hooks/useAuth";
import { usePermissions } from "../../auth/hooks/usePermissions";
import { navForRole } from "../config/dashboardNav";
import { ADMIN_NAV } from "../../admin/config/adminNav";
import { ROLES } from "../../auth/config/roles";
import RoleTag from "./RoleTag";
import DashNavLink from "./DashNavLink";
import DashNavGroup from "./DashNavGroup";

/**
 * Role-aware dashboard sidebar. Lists only the sections the current role is
 * permitted to use (defence in depth on top of the route guards). Labels are
 * translated; links are in-page anchors on the active role dashboard.
 */
const DashboardSidebar = () => {
  const { t, i18n } = useTranslation();
  const { role } = useAuth();
  const { can } = usePermissions();
  const isAdmin = role === ROLES.PLATFORM_ADMIN;

  // El panel admin navega por sub-rutas (ADMIN_NAV); los dashboards de rol
  // siguen usando anclas de scroll dentro de su página (navForRole).
  // Los grupos del panel admin se muestran ordenados por su etiqueta traducida.
  const adminItems = ADMIN_NAV
    .filter((it) => !it.permission || can(it.permission))
    .slice()
    .sort((a, b) =>
      t(a.labelKey, a.fallback).localeCompare(t(b.labelKey, b.fallback), i18n.language),
    );
  const roleItems = navForRole(role).filter((it) => !it.permission || can(it.permission));

  return (
    <aside className="dash-sidebar">
      <div className="dash-brand">
        <Link to="/" className="nav-logo" style={{ marginRight: 0, fontSize: 20 }}>FAS<span>·</span>AF</Link>
        <div className="dash-brand-sub">{t("dash.workspace")}</div>
      </div>

      {role && <RoleTag role={role} />}

      {isAdmin ? (
        <nav className="dash-nav">
          <DashNavLink to="/internal/control" end icon="🛡">
            {t("sections.control")}
          </DashNavLink>
          {adminItems.map((it) => (
            <DashNavGroup key={it.id} item={it} />
          ))}
        </nav>
      ) : (
        <nav className="dash-nav">
          {roleItems.map((it) => (
            <DashNavLink key={it.id} href={`#${it.id}`} icon={it.icon}>{t(it.labelKey)}</DashNavLink>
          ))}
        </nav>
      )}

      {/* Accesos transversales disponibles para cualquier usuario autenticado */}
      <nav className="dash-nav">
        <DashNavLink to="/dashboard/messages" icon="✉️">{t("messaging.title", "Messages")}</DashNavLink>
        <DashNavLink to="/dashboard/offers" icon="📨">{t("offers.title", "Offers")}</DashNavLink>
        <DashNavLink to="/favorites" icon="⭐">{t("favorites.title", "Favorites")}</DashNavLink>
        <DashNavLink to="/dashboard/notifications" icon="🔔">{t("realtime.notifications", "Notifications")}</DashNavLink>
        <DashNavLink to="/dashboard/account" icon="⚙️">{t("account.title", "Account")}</DashNavLink>
      </nav>

      <DashNavLink to="/" icon="←" className="dash-nav-foot">{t("dash.back")}</DashNavLink>
    </aside>
  );
};

export default DashboardSidebar;
