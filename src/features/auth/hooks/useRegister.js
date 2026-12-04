import { useCallback, useState } from "react";
import { useSignUp, useSignUpConfirm } from "./useAuthApi";
import { registrationProfile, SIGN_UP_ROLE } from "../config/roles";

/**
 * Orquesta el registro público en dos pasos contra el backend (Cognito):
 *
 *   1. register({ email, password, userType })
 *        → crea la cuenta (`signUp`). El backend responde `confirmed: false` y
 *          envía un código de confirmación por email. Pasamos a `awaitingCode`.
 *   2. confirm(code)
 *        → valida el código (`signUpConfirm`). Si es correcto, `confirmed`
 *          pasa a true (la página redirige al login); si no, se expone `error`.
 *
 * `userType` es el perfil de registro (scout/club/coach/…, config/roles.js
 * REGISTRATION_PROFILES) y se envía como el enum UserType que acepta la API
 * (CLUB_ADMIN, COACH, REFEREE o PUBLIC). `role` es obligatorio en la API
 * (SignUpInput.role: String!) y se pide siempre el de menos permisos (PUBLIC);
 * el backend lo sube al pagar el plan.
 */
export const useRegister = () => {
  const signUpMut = useSignUp();
  const confirmMut = useSignUpConfirm();
  const [error, setError] = useState(null);
  const [pendingEmail, setPendingEmail] = useState(null);
  const [awaitingCode, setAwaitingCode] = useState(false);
  const [confirmed, setConfirmed] = useState(false);

  const register = useCallback(
    async ({ email, password, userType }) => {
      setError(null);
      const cleanEmail = String(email).trim();
      try {
        await signUpMut.mutateAsync({
          email: cleanEmail,
          password,
          userType: registrationProfile(userType)?.userType ?? "PUBLIC",
          role: SIGN_UP_ROLE,
        });
        setPendingEmail(cleanEmail);
        setAwaitingCode(true);
        return { ok: true };
      } catch (e) {
        setError(e.message);
        return { error: e.message };
      }
    },
    [signUpMut],
  );

  const confirm = useCallback(
    async (code) => {
      setError(null);
      try {
        await confirmMut.mutateAsync({ email: pendingEmail, code: String(code).trim() });
        setConfirmed(true);
        return { ok: true };
      } catch (e) {
        setError(e.message);
        return { error: e.message };
      }
    },
    [confirmMut, pendingEmail],
  );

  /** Vuelve del paso de código al formulario de registro. */
  const cancel = useCallback(() => {
    setAwaitingCode(false);
    setPendingEmail(null);
    setError(null);
  }, []);

  const resetError = useCallback(() => setError(null), []);

  return {
    register,
    confirm,
    cancel,
    resetError,
    pendingEmail,
    awaitingCode,
    confirmed,
    registering: signUpMut.isPending,
    confirming: confirmMut.isPending,
    error,
  };
};

export default useRegister;
