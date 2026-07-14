/**
 * Hooks de react-query para el flujo de autenticación real (authApi.js).
 * Conviven con el auth mock (authSlice/useAuth); adóptalos cuando migres
 * el login a la API real.
 */
import { useMutation, useQuery } from "@tanstack/react-query";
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

/** Permisos del rol indicado (requiere estar autenticado). */
export const usePermissions = (role) =>
  useQuery({
    queryKey: ["permissions", role],
    queryFn: ({ signal }) => fetchPermissions(role, { signal }),
    enabled: Boolean(role),
  });

/** Limpia los tokens locales (logout del lado cliente). */
export const useLogoutTokens = () => clearTokens;
