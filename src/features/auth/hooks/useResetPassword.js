import { useCallback, useState } from "react";
import { useForgotPassword, useForgotPasswordConfirm } from "./useAuthApi";

/**
 * Orquesta el reseteo de contraseña en dos pasos contra el backend (Cognito):
 *
 *   1. requestCode(email)
 *        → `forgotPassword`: el backend envía un código al email. Pasamos a
 *          `awaitingCode` guardando el email.
 *   2. confirmReset({ code, newPassword })
 *        → `forgotPasswordConfirm`: valida el código y fija la nueva contraseña.
 *          Si es correcto, `done` pasa a true (la página redirige al login); si
 *          no, se expone `error`.
 */
export const useResetPassword = () => {
  const requestMut = useForgotPassword();
  const confirmMut = useForgotPasswordConfirm();
  const [error, setError] = useState(null);
  const [pendingEmail, setPendingEmail] = useState(null);
  const [awaitingCode, setAwaitingCode] = useState(false);
  const [done, setDone] = useState(false);

  const requestCode = useCallback(
    async (email) => {
      setError(null);
      const cleanEmail = String(email).trim();
      try {
        await requestMut.mutateAsync({ email: cleanEmail });
        setPendingEmail(cleanEmail);
        setAwaitingCode(true);
        return { ok: true };
      } catch (e) {
        setError(e.message);
        return { error: e.message };
      }
    },
    [requestMut],
  );

  const confirmReset = useCallback(
    async ({ code, newPassword }) => {
      setError(null);
      try {
        await confirmMut.mutateAsync({
          email: pendingEmail,
          code: String(code).trim(),
          newPassword,
        });
        setDone(true);
        return { ok: true };
      } catch (e) {
        setError(e.message);
        return { error: e.message };
      }
    },
    [confirmMut, pendingEmail],
  );

  /** Vuelve del paso de código al formulario de email. */
  const cancel = useCallback(() => {
    setAwaitingCode(false);
    setPendingEmail(null);
    setError(null);
  }, []);

  const resetError = useCallback(() => setError(null), []);

  return {
    requestCode,
    confirmReset,
    cancel,
    resetError,
    pendingEmail,
    awaitingCode,
    done,
    requesting: requestMut.isPending,
    confirming: confirmMut.isPending,
    error,
  };
};

export default useResetPassword;
