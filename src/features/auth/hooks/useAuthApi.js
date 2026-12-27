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
  adminCreateUser,
  adminUpdateUser,
  removeRoleByEmail,
  fetchUsers,
  suspendUser,
  reactivateUser,
  deleteUser,
  fetchMyEditorAccess,
  fetchUserEditorAccess,
  assignEditorScope,
  revokeEditorScope,
  fetchAuditLogs,
  updateMyProfile,
  changePassword,
  disableMfa,
} from "../api/authApi";
import { clearTokens } from "../../../lib/authToken";

/**
 * Invalida todo lo que cambia al modificar roles o scopes: los listados de
 * cuentas, los permisos, el acceso editorial propio y el de terceros, y la
 * auditoría (que registra la mutación).
 */
const invalidateAccess = (qc) => {
  qc.invalidateQueries({ queryKey: ["myEditorAccess"] });
  qc.invalidateQueries({ queryKey: ["userEditorAccess"] });
  qc.invalidateQueries({ queryKey: ["users"] });
  qc.invalidateQueries({ queryKey: ["permissions"] });
  qc.invalidateQueries({ queryKey: ["auditLogs"] });
};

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
  return useMutation({
    mutationFn: assignRoleByEmail,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["roles"] });
      invalidateAccess(qc);
    },
  });
};

/** Alta completa de usuario con contraseña, rol y scope opcional. */
export const useAdminCreateUser = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: adminCreateUser,
    onSuccess: () => invalidateAccess(qc),
  });
};

/** Editar cuenta existente: contraseña opcional, rol y scope. */
export const useAdminUpdateUser = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: adminUpdateUser,
    onSuccess: () => invalidateAccess(qc),
  });
};

/** Quitar rol por email (SUPER_ADMIN). */
export const useRemoveRole = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: removeRoleByEmail,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["roles"] });
      invalidateAccess(qc);
    },
  });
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

/** Elimina definitivamente la cuenta para poder registrarla de nuevo. */
export const useDeleteUser = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: deleteUser,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["users"] });
      qc.invalidateQueries({ queryKey: ["userEditorAccess"] });
      qc.invalidateQueries({ queryKey: ["auditLogs"] });
    },
  });
};

/* ─────────────── Acceso editorial y auditoría (FP-69) ─────────────── */

/** Acceso editorial (roles + scopes) del usuario autenticado. */
export const useMyEditorAccess = (options = {}) =>
  useQuery({
    queryKey: ["myEditorAccess"],
    queryFn: ({ signal }) => fetchMyEditorAccess({ signal }),
    ...options,
  });

/** Acceso editorial de un usuario concreto (solo ADMIN/OPERATOR/SUPER_ADMIN). */
export const useUserEditorAccess = (userId, options = {}) =>
  useQuery({
    queryKey: ["userEditorAccess", userId],
    queryFn: ({ signal }) => fetchUserEditorAccess(userId, { signal }),
    enabled: Boolean(userId),
    ...options,
  });

/** Asignar scope editorial; invalida acceso, usuarios, permisos y auditoría. */
export const useAssignEditorScope = () => {
  const qc = useQueryClient();
  return useMutation({ mutationFn: assignEditorScope, onSuccess: () => invalidateAccess(qc) });
};

/** Revocar scope editorial; invalida acceso, usuarios, permisos y auditoría. */
export const useRevokeEditorScope = () => {
  const qc = useQueryClient();
  return useMutation({ mutationFn: revokeEditorScope, onSuccess: () => invalidateAccess(qc) });
};

/** Log de auditoría paginado/filtrado. */
export const useAuditLogs = (filters = {}, options = {}) =>
  useQuery({
    queryKey: ["auditLogs", filters],
    queryFn: ({ signal }) => fetchAuditLogs(filters, { signal }),
    ...options,
  });

/* ─────────────── Cuenta propia ─────────────── */

export const useUpdateMyProfile = () => useMutation({ mutationFn: updateMyProfile });
export const useChangePassword = () => useMutation({ mutationFn: changePassword });
export const useDisableMfa = () => useMutation({ mutationFn: disableMfa });
