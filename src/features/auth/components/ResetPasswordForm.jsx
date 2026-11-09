import PropTypes from "prop-types";
import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";

/**
 * Step 2 of the password reset: enter the emailed code and a new password
 * (typed twice to avoid typos). Presentational — validates and calls
 * `onSubmit({ code, newPassword })`; the page confirms the reset. `onCancel`
 * returns to the email step.
 */
const ResetPasswordForm = ({ onSubmit, onCancel, email, error, loading = false, onChange }) => {
  const { t } = useTranslation();
  const {
    register,
    handleSubmit,
    getValues,
    formState: { errors },
  } = useForm({ defaultValues: { code: "", newPassword: "", confirmPassword: "" } });

  const submit = (data) => onSubmit({ code: data.code.trim(), newPassword: data.newPassword });

  return (
    <form onSubmit={handleSubmit(submit)} noValidate>
      <div className="ik" style={{ marginBottom: 6 }}>{t("auth.resetSentTo")}</div>
      <div className="mn green" style={{ fontSize: 13, marginBottom: 16, wordBreak: "break-all" }}>{email}</div>

      <label className="ik" style={{ display: "block", marginBottom: 6 }}>{t("auth.resetCode")}</label>
      <input
        type="text"
        inputMode="numeric"
        autoComplete="one-time-code"
        maxLength={6}
        className="dash-input"
        placeholder="000000"
        onInput={() => onChange?.()}
        {...register("code", {
          required: t("auth.confirmCodeRequired"),
          pattern: { value: /^\d{6}$/, message: t("auth.confirmCodeInvalid") },
        })}
      />
      {errors.code && <div className="red" style={{ fontSize: "var(--fs-sm)", marginTop: 4 }}>{errors.code.message}</div>}

      <label className="ik" style={{ display: "block", margin: "16px 0 6px" }}>{t("auth.newPasswordLabel")}</label>
      <input
        type="password"
        className="dash-input"
        placeholder="••••••••"
        autoComplete="new-password"
        onInput={() => onChange?.()}
        {...register("newPassword", {
          required: t("auth.passwordRequired"),
          minLength: { value: 8, message: t("auth.passwordMin") },
        })}
      />
      {errors.newPassword && <div className="red" style={{ fontSize: "var(--fs-sm)", marginTop: 4 }}>{errors.newPassword.message}</div>}

      <label className="ik" style={{ display: "block", margin: "16px 0 6px" }}>{t("auth.confirmPasswordLabel")}</label>
      <input
        type="password"
        className="dash-input"
        placeholder="••••••••"
        autoComplete="new-password"
        onInput={() => onChange?.()}
        {...register("confirmPassword", {
          required: t("auth.passwordRequired"),
          validate: (v) => v === getValues("newPassword") || t("auth.passwordMismatch"),
        })}
      />
      {errors.confirmPassword && <div className="red" style={{ fontSize: "var(--fs-sm)", marginTop: 4 }}>{errors.confirmPassword.message}</div>}

      {error && (
        <div role="alert" style={{ marginTop: 14, padding: "9px 12px", borderRadius: 6, background: "rgba(230,57,70,.1)", border: "1px solid rgba(230,57,70,.3)", color: "var(--red)", fontSize: 12 }}>
          {error}
        </div>
      )}

      <button type="submit" className="btn-explore" style={{ marginTop: 18 }} disabled={loading}>
        {loading ? t("auth.resetting") : t("auth.resetSubmit")}
      </button>
      <button
        type="button"
        onClick={onCancel}
        style={{ marginTop: 12, width: "100%", background: "none", border: "none", color: "var(--text2)", fontSize: 12, cursor: "pointer", textDecoration: "underline" }}
      >
        {t("auth.resetBack")}
      </button>
    </form>
  );
};

ResetPasswordForm.propTypes = {
  onSubmit: PropTypes.func.isRequired,
  onCancel: PropTypes.func.isRequired,
  email: PropTypes.string,
  error: PropTypes.string,
  loading: PropTypes.bool,
  onChange: PropTypes.func,
};

export default ResetPasswordForm;
