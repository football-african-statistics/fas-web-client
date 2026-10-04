/**
 * Hooks de react-query para el flujo de autenticación real (authApi.js).
 * Conviven con el auth mock (authSlice/useAuth); adóptalos cuando migres
 * el login a la API real.
 */
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  signUp,
  signUpConfirm,
  signIn,
  verifyMfa,
  setupMfa,
  verifyMfaSetup,
  forgotPassword,
  forgotPasswordConfirm,
  fetchPermissions,
  fetchRoles,
  fetchPermissionCatalog,
  assignRoleByEmail,
  removeRoleByEmail,
  fetchUsers,
  suspendUser,
  reactivateUser,
  updateMyProfile,
  changePassword,
  disableMfa,
} from "../api/authApi";
import { clearTokens } from "../../../lib/authToken";

export const useSignUp = () => useMutation({ mutationFn: signUp });
export const useSignUpConfirm = () => useMutation({ mutationFn: signUpConfirm });
export const useSignIn = () => useMutation({ mutationFn: signIn });
export const useVerifyMfa = () => useMutation({ mutationFn: verifyMfa });
export const useSetupMfa = () => useMutation({ mutationFn: setupMfa });
export const useVerifyMfaSetup = () => useMutation({ mutationFn: verifyMfaSetup });
export const useForgotPassword = () => useMutation({ mutationFn: forgotPassword });
export const useForgotPasswordConfirm = () => useMutation({ mutationFn: forgotPasswordConfirm });

/** Códigos de permiso del rol indicado (rolePermissions). */
export const usePermissions = (role) =>
  useQuery({
    queryKey: ["permissions", role],
    queryFn: ({ signal }) => fetchPermissions(role, { signal }),
    enabled: Boolean(role),
  });

/** Roles de la plataforma. */
export const useRoles = () =>
  useQuery({ queryKey: ["roles"], queryFn: ({ signal }) => fetchRoles({ signal }) });

/** Catálogo completo de permisos. */
export const usePermissionCatalog = () =>
  useQuery({ queryKey: ["permissionCatalog"], queryFn: ({ signal }) => fetchPermissionCatalog({ signal }) });

/** Asignar rol por email (SUPER_ADMIN). */
export const useAssignRole = () => {
  const qc = useQueryClient();
  return useMutation({ mutationFn: assignRoleByEmail, onSuccess: () => qc.invalidateQueries({ queryKey: ["roles"] }) });
};

/** Quitar rol por email (SUPER_ADMIN). */
export const useRemoveRole = () => {
  const qc = useQueryClient();
  return useMutation({ mutationFn: removeRoleByEmail, onSuccess: () => qc.invalidateQueries({ queryKey: ["roles"] }) });
};

/** Limpia los tokens locales (logout del lado cliente). */
export const useLogoutTokens = () => clearTokens;

/* ─────────────── Cuentas (SUPER_ADMIN) ─────────────── */

/** Cuentas de la plataforma, filtrables por rol o email. Requiere token. */
export const useUsers = ({ page = 1, limit = 50, role, email, enabled = true } = {}) =>
  useQuery({
    queryKey: ["users", { page, limit, role, email }],
    queryFn: ({ signal }) => fetchUsers({ page, limit, role, email, signal }),
    enabled,
  });

/** Suspender cuenta por email. */
export const useSuspendUser = () => {
  const qc = useQueryClient();
  return useMutation({ mutationFn: suspendUser, onSuccess: () => qc.invalidateQueries({ queryKey: ["users"] }) });
};

/** Reactivar cuenta por email. */
export const useReactivateUser = () => {
  const qc = useQueryClient();
  return useMutation({ mutationFn: reactivateUser, onSuccess: () => qc.invalidateQueries({ queryKey: ["users"] }) });
};

/* ─────────────── Cuenta propia ─────────────── */

export const useUpdateMyProfile = () => useMutation({ mutationFn: updateMyProfile });
export const useChangePassword = () => useMutation({ mutationFn: changePassword });
export const useDisableMfa = () => useMutation({ mutationFn: disableMfa });
