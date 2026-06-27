import { Navigate } from "react-router-dom";
import { useAuth } from "../../auth/hooks/useAuth";
import { homeForRole } from "../../auth/config/roles";

/** /dashboard entry point — forwards each role to its own panel. */
const DashboardIndex = () => {
  const { role } = useAuth();
  return <Navigate to={homeForRole(role)} replace />;
};

export default DashboardIndex;
