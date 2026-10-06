import PropTypes from "prop-types";
import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";

/**
 * Step 1 of the password reset: ask for the account email. Presentational — it
 * validates the email and calls `onSubmit(email)`; the page requests the reset
 * code. `onChange` clears a stale server error as the user types.
 */
const ForgotPasswordRequestForm = ({ onSubmit, error, loading = false, onChange }) => {
  const { t } = useTranslation();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({ defaultValues: { email: "" } });

  const submit = (data) => onSubmit(data.email);

  return (
    <form onSubmit={handleSubmit(submit)} noValidate>
      <label className="ik" style={{ display: "block", marginBottom: 6 }}>{t("auth.email")}</label>
      <input
        type="email"
        className="dash-input"
        placeholder="you@fas.africa"
        autoComplete="email"
        onInput={() => onChange?.()}
        {...register("email", {
          required: t("auth.emailRequired"),
          pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: t("auth.emailInvalid") },
        })}
      />
      {errors.email && <div className="red" style={{ fontSize: "var(--fs-sm)", marginTop: 4 }}>{errors.email.message}</div>}

      {error && (
        <div role="alert" style={{ marginTop: 14, padding: "9px 12px", borderRadius: 6, background: "rgba(230,57,70,.1)", border: "1px solid rgba(230,57,70,.3)", color: "var(--red)", fontSize: 12 }}>
          {error}
        </div>
      )}

      <button type="submit" className="btn-explore" style={{ marginTop: 18 }} disabled={loading}>
        {loading ? t("auth.forgotSending") : t("auth.forgotSendCode")}
      </button>
    </form>
  );
};

ForgotPasswordRequestForm.propTypes = {
  onSubmit: PropTypes.func.isRequired,
  error: PropTypes.string,
  loading: PropTypes.bool,
  onChange: PropTypes.func,
};

export default ForgotPasswordRequestForm;
