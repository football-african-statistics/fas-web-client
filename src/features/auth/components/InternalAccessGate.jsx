import { useEffect, useMemo, useState } from "react";
import PropTypes from "prop-types";
import { Navigate } from "react-router-dom";
import { useDispatch } from "react-redux";
import { getIdToken, getIdTokenClaims } from "../../../lib/authToken";
import { loginSuccess } from "../../../app/slices/authSlice";
import { useMyEditorAccess } from "../hooks/useAuthApi";
import {
  hasInternalBackendRole,
  resolveBackendRole,
  ROLE_META,
} from "../config/roles";

/**
 * Authoritative gate for the hidden internal panel.
 *
 * The Redux user is only a UI cache (and can be edited in localStorage), so it
 * is never enough to open /internal/control. This gate requires a real idToken
 * and asks auth-service for the current roles/scopes before rendering children.
 */
const InternalAccessGate = ({ children }) => {
  const dispatch = useDispatch();
  const claims = getIdTokenClaims();
  const token = getIdToken();
  const enabled = Boolean(token && claims?.sub);
  const access = useMyEditorAccess({ enabled, retry: false });
  const [synced, setSynced] = useState(false);

  const roles = useMemo(
    () => (Array.isArray(access.data?.roles) ? access.data.roles : []),
    [access.data],
  );
  const rolesKey = roles.join("|");
  const allowed = hasInternalBackendRole(roles);
  const role = resolveBackendRole(roles);

  useEffect(() => {
    if (!enabled || !access.isSuccess) return;
    if (!allowed) {
      setSynced(true);
      return;
    }
    const serverUser = {
      id: claims.sub,
      name: claims.email ?? "FAS User",
      email: claims.email ?? "",
      role,
      avatar: ROLE_META[role]?.icon ?? "👤",
      org: "FAS Africa",
      backendRole: roles[0] ?? null,
      backendRoles: roles,
    };
    dispatch(loginSuccess(serverUser));
    setSynced(true);
    // The server role set is the only input that changes the synced user.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, access.isSuccess, allowed, rolesKey]);

  if (!enabled) return <Navigate to="/" replace />;
  if (access.isError) return <Navigate to="/" replace />;
  if (access.isLoading || !synced) {
    return <div className="dash-empty" role="status">Loading…</div>;
  }
  if (!allowed) return <Navigate to="/" replace />;
  return children;
};

InternalAccessGate.propTypes = {
  children: PropTypes.node.isRequired,
};

export default InternalAccessGate;