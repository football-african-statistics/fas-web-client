import PropTypes from "prop-types";
import Can from "../../auth/components/Can";

/**
 * Dashboard action button. When `permission` is set it is wrapped in <Can>, so
 * it only renders for roles that hold the permission — letting a single page
 * degrade gracefully per role. Without `permission` it always renders.
 */
const DashAction = ({ permission, mode = "any", children, variant = "g", ...props }) => {
  const btn = (
    <button className={`dash-btn dash-btn-${variant}`} {...props}>
      {children}
    </button>
  );
  return permission ? <Can permission={permission} mode={mode}>{btn}</Can> : btn;
};

DashAction.propTypes = {
  permission: PropTypes.oneOfType([PropTypes.string, PropTypes.arrayOf(PropTypes.string)]),
  mode: PropTypes.oneOf(["any", "all"]),
  children: PropTypes.node,
  variant: PropTypes.oneOf(["g", "o", "r"]),
};

export default DashAction;
