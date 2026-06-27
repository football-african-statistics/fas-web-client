import PropTypes from "prop-types";
import { useTranslation } from "react-i18next";
import { ROLE_META, ROLES } from "../../auth/config/roles";

/** Pill showing a role's icon + translated label, accented with its colour. */
const RoleTag = ({ role }) => {
  const { t } = useTranslation();
  const meta = ROLE_META[role];
  if (!meta) return null;
  return (
    <span className="dash-role-tag" style={{ borderColor: meta.color }}>
      <span style={{ fontSize: 16 }}>{meta.icon}</span>
      <span>{t(`roles.${role}`)}</span>
    </span>
  );
};

RoleTag.propTypes = {
  role: PropTypes.oneOf(Object.values(ROLES)).isRequired,
};

export default RoleTag;
