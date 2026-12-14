import { useSelector, useDispatch } from "react-redux";
import { useCallback } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  login as loginAction,
  logout as logoutAction,
  clearAuthError,
  selectUser,
  selectRole,
  selectIsAuthenticated,
  selectAuthStatus,
  selectAuthError,
} from "../../../app/slices/authSlice";
import { ROLE_META } from "../config/roles";
import { clearTokens } from "../../../lib/authToken";

/**
 * Convenience hook around the auth slice. Exposes the current user, role
 * metadata, and login/logout actions. Components should use this instead of
 * reaching into the store directly.
 */
export const useAuth = () => {
  const dispatch = useDispatch();
  const queryClient = useQueryClient();
  const user = useSelector(selectUser);
  const role = useSelector(selectRole);
  const isAuthenticated = useSelector(selectIsAuthenticated);
  const status = useSelector(selectAuthStatus);
  const error = useSelector(selectAuthError);

  const login = useCallback((email, password) => dispatch(loginAction({ email, password })), [dispatch]);
  const logout = useCallback(() => {
    clearTokens(); // limpia los tokens reales (no-op para usuarios mock)
    queryClient.clear(); // evita que el acceso de una cuenta pase a otra
    dispatch(logoutAction());
  }, [dispatch, queryClient]);
  const resetError = useCallback(() => dispatch(clearAuthError()), [dispatch]);

  return {
    user,
    role,
    roleMeta: role ? ROLE_META[role] : null,
    isAuthenticated,
    status,
    error,
    login,
    logout,
    resetError,
  };
};

export default useAuth;
