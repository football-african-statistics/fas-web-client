import { useCallback, useState } from "react";
import { useDispatch } from "react-redux";
import { useQueryClient } from "@tanstack/react-query";
import { useSignIn, useVerifyMfa } from "./useAuthApi";
import { getIdTokenClaims } from "../../../lib/authToken";
import { loginSuccess } from "../../../app/slices/authSlice";
import { mapBackendRole, ROLE_META } from "../config/roles";

/**
 * Construye el objeto `user` público (la forma que espera el resto de la app:
 * { id, name, email, role, avatar, org }) a partir de los claims del idToken.
 * El backend no envía `name`, así que se usa el email como etiqueta.
 */
const userFromClaims = (claims) => {
  const backendRole = claims?.["custom:role"] ?? null;
  const role = mapBackendRole(backendRole);
  return {
    id: claims?.sub ?? claims?.["cognito:username"] ?? "unknown",
    name: claims?.email ?? "FAS User",
    email: claims?.email ?? "",
    role,
    avatar: ROLE_META[role]?.icon ?? "👤",
    org: "FAS Africa",
    backendRole,
  };
};

/**
 * Orquesta el login real contra Cognito (con reto MFA) y puentea el resultado
 * al auth slice, de modo que toda la RBAC de la app (ProtectedRoute, RequireRole,
 * Can, dashboards) siga funcionando sin cambios. Convive con el login mock que
 * usan los chips de cuentas demo.
 *
 * Flujo:
 *   signIn(email, password)
 *     → si mfaRequired: guarda `session` y expone `mfaRequired = true`
 *     → si no: puentea los tokens al slice (login completo)
 *   verifyMfa(code) → completa el login con el código de un solo uso.
 */
export const useRealLogin = () => {
  const dispatch = useDispatch();
  const queryClient = useQueryClient();
  const signInMut = useSignIn();
  const verifyMfaMut = useVerifyMfa();
  const [session, setSession] = useState(null);
  const [pendingEmail, setPendingEmail] = useState(null);
  const [error, setError] = useState(null);

  // Lee los claims del idToken ya persistido por authApi y refleja el user.
  const bridge = useCallback(() => {
    queryClient.clear();
    dispatch(loginSuccess(userFromClaims(getIdTokenClaims())));
  }, [dispatch, queryClient]);

  const signIn = useCallback(
    async (email, password) => {
      setError(null);
      try {
        const res = await signInMut.mutateAsync({ email, password });
        if (res?.mfaRequired) {
          setSession(res.session);
          setPendingEmail(email);
          return { mfaRequired: true };
        }
        bridge();
        return { mfaRequired: false };
      } catch (e) {
        setError(e.message);
        return { error: e.message };
      }
    },
    [signInMut, bridge],
  );

  const verifyMfa = useCallback(
    async (code) => {
      setError(null);
      try {
        await verifyMfaMut.mutateAsync({ email: pendingEmail, code, session });
        bridge();
        return {};
      } catch (e) {
        setError(e.message);
        return { error: e.message };
      }
    },
    [verifyMfaMut, pendingEmail, session, bridge],
  );

  const cancelMfa = useCallback(() => {
    setSession(null);
    setPendingEmail(null);
    setError(null);
  }, []);

  const resetError = useCallback(() => setError(null), []);

  return {
    signIn,
    verifyMfa,
    cancelMfa,
    resetError,
    mfaRequired: Boolean(session),
    pendingEmail,
    loading: signInMut.isPending || verifyMfaMut.isPending,
    error,
  };
};

export default useRealLogin;
