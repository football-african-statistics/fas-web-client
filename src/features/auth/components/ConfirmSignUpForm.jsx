import PropTypes from "prop-types";
import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";

/**
 * Sign-up confirmation form, shown after registration. The backend emails a
 * one-time code; the user enters it here to activate the account. Presentational:
 * validates a 6-digit code and calls `onSubmit(code)`; the page owns the actual
 * verification. Mirrors MfaForm's markup so both code steps look alike.
 */
const ConfirmSignUpForm = ({ onSubmit, onCancel, email, error, loading = false, onChange }) => {
  const { t } = useTranslation();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({ defaultValues: { code: "" } });

  const submit = (data) => onSubmit(data.code.trim());

  return (
    <form onSubmit={handleSubmit(submit)} noValidate>
      <div className="ik" style={{ marginBottom: 6 }}>{t("auth.confirmSentTo")}</div>
      <div className="mn green" style={{ fontSize: 13, marginBottom: 16, wordBreak: "break-all" }}>{email}</div>

      <label className="ik" style={{ display: "block", marginBottom: 6 }}>{t("auth.confirmCode")}</label>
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

      {error && (
        <div role="alert" style={{ marginTop: 14, padding: "9px 12px", borderRadius: 6, background: "rgba(230,57,70,.1)", border: "1px solid rgba(230,57,70,.3)", color: "var(--red)", fontSize: 12 }}>
          {error}
        </div>
      )}

      <button type="submit" className="btn-explore" style={{ marginTop: 18 }} disabled={loading}>
        {loading ? t("auth.confirming") : t("auth.confirm")}
      </button>
      <button
        type="button"
        onClick={onCancel}
        style={{ marginTop: 12, width: "100%", background: "none", border: "none", color: "var(--text2)", fontSize: 12, cursor: "pointer", textDecoration: "underline" }}
      >
        {t("auth.confirmBack")}
      </button>
    </form>
  );
};

ConfirmSignUpForm.propTypes = {
  onSubmit: PropTypes.func.isRequired,
  onCancel: PropTypes.func.isRequired,
  email: PropTypes.string,
  error: PropTypes.string,
  loading: PropTypes.bool,
  onChange: PropTypes.func,
};

export default ConfirmSignUpForm;
