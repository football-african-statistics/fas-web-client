import PropTypes from "prop-types";
import { usePermissions } from "../hooks/usePermissions";

/**
 * UI-level permission gate. Renders children only when the current role holds
 * the permission(s); otherwise renders `fallback` (default: nothing).
 *
 *   <Can permission="transfers:manage"><Button>Add transfer</Button></Can>
 *   <Can permission={["a","b"]} mode="all">…</Can>
 */
const Can = ({ permission, mode = "any", fallback = null, children }) => {
  const { can } = usePermissions();
  return can(permission, { mode }) ? children : fallback;
};

Can.propTypes = {
  permission: PropTypes.oneOfType([PropTypes.string, PropTypes.arrayOf(PropTypes.string)]).isRequired,
  mode: PropTypes.oneOf(["any", "all"]),
  fallback: PropTypes.node,
  children: PropTypes.node,
};

export default Can;
