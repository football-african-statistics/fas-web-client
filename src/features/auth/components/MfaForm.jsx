import PropTypes from "prop-types";
import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";

/**
 * MFA challenge form, shown after sign-in when the account requires a one-time
 * code. Presentational: validates a 6-digit code and calls `onSubmit(code)`;
 * the page owns the verification. Mirrors LoginForm's markup and design tokens
 * so the two steps look like one flow.
 */
const MfaForm = ({ onSubmit, onCancel, email, error, loading = false, onChange }) => {
  const { t } = useTranslation();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({ defaultValues: { code: "" } });

  const submit = (data) => onSubmit(data.code.trim());

  return (
    <form onSubmit={handleSubmit(submit)} noValidate>
      <div className="ik" style={{ marginBottom: 6 }}>{t("auth.mfaSentTo")}</div>
      <div className="mn green" style={{ fontSize: 13, marginBottom: 16, wordBreak: "break-all" }}>{email}</div>

      <label className="ik" style={{ display: "block", marginBottom: 6 }}>{t("auth.mfaCode")}</label>
      <input
        type="text"
        inputMode="numeric"
        autoComplete="one-time-code"
        maxLength={6}
        className="dash-input"
        placeholder="000000"
        onInput={() => onChange?.()}
        {...register("code", {
          required: t("auth.mfaCodeRequired"),
          pattern: { value: /^\d{6}$/, message: t("auth.mfaCodeInvalid") },
        })}
      />
      {errors.code && <div className="red" style={{ fontSize: "var(--fs-sm)", marginTop: 4 }}>{errors.code.message}</div>}

      {error && (
        <div role="alert" style={{ marginTop: 14, padding: "9px 12px", borderRadius: 6, background: "rgba(230,57,70,.1)", border: "1px solid rgba(230,57,70,.3)", color: "var(--red)", fontSize: 12 }}>
          {error}
        </div>
      )}

      <button type="submit" className="btn-explore" style={{ marginTop: 18 }} disabled={loading}>
        {loading ? t("auth.verifying") : t("auth.verify")}
      </button>
      <button
        type="button"
        onClick={onCancel}
        style={{ marginTop: 12, width: "100%", background: "none", border: "none", color: "var(--text2)", fontSize: 12, cursor: "pointer", textDecoration: "underline" }}
      >
        {t("auth.mfaBack")}
      </button>
    </form>
  );
};

MfaForm.propTypes = {
  onSubmit: PropTypes.func.isRequired,
  onCancel: PropTypes.func.isRequired,
  email: PropTypes.string,
  error: PropTypes.string,
  loading: PropTypes.bool,
  onChange: PropTypes.func,
};

export default MfaForm;
