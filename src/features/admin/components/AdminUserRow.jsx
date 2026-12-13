import PropTypes from "prop-types";
import { useTranslation } from "react-i18next";
import Badge from "../../../components/atoms/Badge";
import DashAction from "../../dashboard/components/DashAction";
import { ROLES } from "../../auth/config/roles";

/**
 * One row of the admin user-management table. Action buttons are permission
 * gated, so they only appear for an admin holding `roles:assign` / `users:manage`.
 */
const AdminUserRow = ({ user, onDelete, onSuspend }) => {
  const { t } = useTranslation();
  return (
    <tr>
      <td style={{ fontWeight: 700 }}><span style={{ marginRight: 8 }}>{user.avatar}</span>{user.name}</td>
      <td><span className="mn">{user.email}</span></td>
      <td><Badge variant={user.role === ROLES.PLATFORM_ADMIN ? "red" : "dim"}>{t(`roles.${user.role}`)}</Badge></td>
      <td className="c"><Badge variant="green">Active</Badge></td>
      <td className="r" style={{ whiteSpace: "nowrap" }}>
        <DashAction permission="roles:assign" variant="o">{t("actions.role")}</DashAction>{" "}
        <DashAction permission="users:manage" variant="r" onClick={onSuspend}>{t("actions.suspend")}</DashAction>{" "}
        <DashAction permission="users:manage" variant="r" onClick={onDelete}>{t("actions.delete", "Delete")}</DashAction>
      </td>
    </tr>
  );
};

AdminUserRow.propTypes = {
  user: PropTypes.shape({
    name: PropTypes.string.isRequired,
    email: PropTypes.string.isRequired,
    role: PropTypes.string.isRequired,
    avatar: PropTypes.node,
  }).isRequired,
  onDelete: PropTypes.func,
  onSuspend: PropTypes.func,
};

export default AdminUserRow;
