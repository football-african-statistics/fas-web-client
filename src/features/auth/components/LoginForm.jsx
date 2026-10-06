import { useEffect } from "react";
import PropTypes from "prop-types";
import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";

/**
 * Email/password login form (react-hook-form). Presentational: it validates
 * the fields and calls `onSubmit(email, password)`; the page owns the actual
 * authentication. `prefill` lets the demo shortcuts fill the inputs, and
 * `onChange` lets the page clear a stale server error as the user types.
 */
const LoginForm = ({ onSubmit, error, loading = false, prefill, onChange }) => {
  const { t } = useTranslation();
  const { register, handleSubmit, setValue, formState: { errors } } = useForm({
    defaultValues: { email: "", password: "" },
  });

  useEffect(() => {
    if (prefill) {
      setValue("email", prefill.email);
      setValue("password", prefill.password);
    }
  }, [prefill, setValue]);

  const submit = (data) => onSubmit(data.email, data.password);

  return (
    <form onSubmit={handleSubmit(submit)} noValidate>
      <label className="ik" style={{ display: "block", marginBottom: 6 }}>{t("auth.email")}</label>
      <input
        type="email"
        className="dash-input"
        placeholder="you@fas.africa"
        onInput={() => onChange?.()}
        {...register("email", { required: t("auth.emailRequired") })}
      />
      {errors.email && <div className="red" style={{ fontSize: "var(--fs-sm)", marginTop: 4 }}>{errors.email.message}</div>}

      <label className="ik" style={{ display: "block", margin: "16px 0 6px" }}>{t("auth.password")}</label>
      <input
        type="password"
        className="dash-input"
        placeholder="••••••"
        onInput={() => onChange?.()}
        {...register("password", { required: t("auth.passwordRequired") })}
      />
      {errors.password && <div className="red" style={{ fontSize: "var(--fs-sm)", marginTop: 4 }}>{errors.password.message}</div>}

      {error && (
        <div role="alert" style={{ marginTop: 14, padding: "9px 12px", borderRadius: 6, background: "rgba(230,57,70,.1)", border: "1px solid rgba(230,57,70,.3)", color: "var(--red)", fontSize: 12 }}>
          {error}
        </div>
      )}

      <button type="submit" className="btn-explore" style={{ marginTop: 18 }} disabled={loading}>
        {loading ? t("auth.signingIn") : t("auth.signIn")}
      </button>
    </form>
  );
};

LoginForm.propTypes = {
  onSubmit: PropTypes.func.isRequired,
  error: PropTypes.string,
  loading: PropTypes.bool,
  prefill: PropTypes.shape({ email: PropTypes.string, password: PropTypes.string }),
  onChange: PropTypes.func,
};

export default LoginForm;
