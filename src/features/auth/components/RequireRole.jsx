import PropTypes from "prop-types";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { homeForRole } from "../config/roles";

/**
 * Restricts a route to one or more roles.
 *
 * - Not authenticated → /login (preserving location).
 * - Authenticated but wrong role → redirect to `redirectTo`.
 *
 * For the hidden admin area we pass redirectTo="/" so an unauthorized visitor
 * is silently dropped on the public home rather than seeing a "403" that would
 * confirm the route exists.
 */
const RequireRole = ({ roles, redirectTo, children }) => {
  const { isAuthenticated, role } = useAuth();
  const location = useLocation();
  const allowed = Array.isArray(roles) ? roles : [roles];

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }
  if (!allowed.includes(role)) {
    return <Navigate to={redirectTo ?? homeForRole(role)} replace />;
  }
  return children ?? <Outlet />;
};

RequireRole.propTypes = {
  roles: PropTypes.oneOfType([PropTypes.string, PropTypes.arrayOf(PropTypes.string)]).isRequired,
  redirectTo: PropTypes.string,
  children: PropTypes.node,
};

export default RequireRole;
