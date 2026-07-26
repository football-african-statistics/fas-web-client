import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useAuth } from "../../auth/hooks/useAuth";
import { usePermissions } from "../../auth/hooks/usePermissions";
import { navForRole } from "../config/dashboardNav";
import RoleTag from "./RoleTag";
import DashNavLink from "./DashNavLink";

/**
 * Role-aware dashboard sidebar. Lists only the sections the current role is
 * permitted to use (defence in depth on top of the route guards). Labels are
 * translated; links are in-page anchors on the active role dashboard.
 */
const DashboardSidebar = () => {
  const { t } = useTranslation();
  const { role } = useAuth();
  const { can } = usePermissions();
  const items = navForRole(role).filter((it) => !it.permission || can(it.permission));

  return (
    <aside className="dash-sidebar">
      <div className="dash-brand">
        <Link to="/" className="nav-logo" style={{ marginRight: 0, fontSize: 20 }}>FAS<span>·</span>AF</Link>
        <div className="dash-brand-sub">{t("dash.workspace")}</div>
      </div>

      {role && <RoleTag role={role} />}

      <nav className="dash-nav">
        {items.map((it) => (
          <DashNavLink key={it.id} href={`#${it.id}`} icon={it.icon}>{t(it.labelKey)}</DashNavLink>
        ))}
      </nav>

      {/* Accesos transversales disponibles para cualquier usuario autenticado */}
      <nav className="dash-nav">
        <DashNavLink to="/dashboard/messages" icon="✉️">{t("messaging.title", "Messages")}</DashNavLink>
        <DashNavLink to="/dashboard/offers" icon="📨">{t("offers.title", "Offers")}</DashNavLink>
        <DashNavLink to="/dashboard/favorites" icon="⭐">{t("favorites.title", "Favorites")}</DashNavLink>
        <DashNavLink to="/dashboard/notifications" icon="🔔">{t("realtime.notifications", "Notifications")}</DashNavLink>
        <DashNavLink to="/dashboard/account" icon="⚙️">{t("account.title", "Account")}</DashNavLink>
      </nav>

      <DashNavLink to="/" icon="←" className="dash-nav-foot">{t("dash.back")}</DashNavLink>
    </aside>
  );
};

export default DashboardSidebar;
