import PropTypes from "prop-types";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useAuth } from "../../auth/hooks/useAuth";
import DashAvatar from "./DashAvatar";
import LanguageSwitcher from "../../../components/atoms/LanguageSwitcher";

/**
 * Dashboard header: page title, signed-in identity, language switcher and
 * logout. Logout clears the auth slice + localStorage and returns to login.
 */
const DashboardTopbar = ({ title, subtitle }) => {
  const { t } = useTranslation();
  const { user, role, roleMeta, logout } = useAuth();
  const navigate = useNavigate();

  const onLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };

  return (
    <header className="dash-topbar">
      <div>
        <h1 className="dash-title">{title}</h1>
        {subtitle && <div className="dash-subtitle">{subtitle}</div>}
      </div>
      <div className="dash-user">
        <LanguageSwitcher />
        <div className="dash-user-meta">
          <div className="dash-user-name">{user?.name}</div>
          <div className="dash-user-role" style={{ color: roleMeta?.color }}>{role ? t(`roles.${role}`) : ""} · {user?.org}</div>
        </div>
        <DashAvatar>{user?.avatar}</DashAvatar>
        <button className="btn-login" onClick={onLogout}>{t("dash.logout")}</button>
      </div>
    </header>
  );
};

DashboardTopbar.propTypes = {
  title: PropTypes.string.isRequired,
  subtitle: PropTypes.string,
};

export default DashboardTopbar;
