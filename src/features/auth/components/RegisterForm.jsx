import PropTypes from "prop-types";
import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { REGISTRABLE_ROLES } from "../config/roles";

/**
 * Registration form (react-hook-form). Presentational: it validates email,
 * password and the account type (userType), then calls
 * `onSubmit({ email, password, userType })`. The page owns the actual sign-up.
 * `userType` is the app role key (coach/player/…); the hook uppercases it for
 * the backend. `onChange` lets the page clear a stale server error as the user
 * types. `checkEmailTaken(email)` (optional, async) rejects emails that already
 * have an account; if it throws, the email is accepted (fail-open).
 */
const RegisterForm = ({ onSubmit, error, loading = false, onChange, checkEmailTaken }) => {
  const { t } = useTranslation();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({ defaultValues: { email: "", password: "", userType: "" } });

  const submit = (data) =>
    onSubmit({ email: data.email, password: data.password, userType: data.userType });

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
          validate: async (value) => {
            if (!checkEmailTaken) return true;
            try {
              return (await checkEmailTaken(value.trim())) ? t("auth.emailTaken", "An account with this email already exists.") : true;
            } catch {
              return true;
            }
          },
        })}
      />
      {errors.email && <div className="red" style={{ fontSize: "var(--fs-sm)", marginTop: 4 }}>{errors.email.message}</div>}

      <label className="ik" style={{ display: "block", margin: "16px 0 6px" }}>{t("auth.password")}</label>
      <input
        type="password"
        className="dash-input"
        placeholder="••••••••"
        autoComplete="new-password"
        onInput={() => onChange?.()}
        {...register("password", {
          required: t("auth.passwordRequired"),
          minLength: { value: 8, message: t("auth.passwordMin") },
        })}
      />
      {errors.password && <div className="red" style={{ fontSize: "var(--fs-sm)", marginTop: 4 }}>{errors.password.message}</div>}

      <label className="ik" style={{ display: "block", margin: "16px 0 6px" }}>{t("auth.userType")}</label>
      <select
        className="dash-input"
        aria-label={t("auth.userType")}
        defaultValue=""
        onChange={() => onChange?.()}
        {...register("userType", { required: t("auth.userTypeRequired") })}
      >
        <option value="" disabled>{t("auth.userTypePlaceholder")}</option>
        {REGISTRABLE_ROLES.map((role) => (
          <option key={role} value={role}>{t(`auth.roles.${role}`)}</option>
        ))}
      </select>
      {errors.userType && <div className="red" style={{ fontSize: "var(--fs-sm)", marginTop: 4 }}>{errors.userType.message}</div>}

      {error && (
        <div role="alert" style={{ marginTop: 14, padding: "9px 12px", borderRadius: 6, background: "rgba(230,57,70,.1)", border: "1px solid rgba(230,57,70,.3)", color: "var(--red)", fontSize: 12 }}>
          {error}
        </div>
      )}

      <button type="submit" className="btn-explore" style={{ marginTop: 18 }} disabled={loading}>
        {loading ? t("auth.registering") : t("auth.register")}
      </button>
    </form>
  );
};

RegisterForm.propTypes = {
  onSubmit: PropTypes.func.isRequired,
  error: PropTypes.string,
  loading: PropTypes.bool,
  onChange: PropTypes.func,
  checkEmailTaken: PropTypes.func,
};

export default RegisterForm;
