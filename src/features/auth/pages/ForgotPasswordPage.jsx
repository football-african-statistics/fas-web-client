import { useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import Breadcrumbs from "../../../components/molecules/Breadcrumbs";
import { useTranslation } from "react-i18next";
import { useResetPassword } from "../hooks/useResetPassword";
import ForgotPasswordRequestForm from "../components/ForgotPasswordRequestForm";
import ResetPasswordForm from "../components/ResetPasswordForm";
import LanguageSwitcher from "../../../components/atoms/LanguageSwitcher";

/**
 * Public password reset in two steps:
 *   1. Enter the account email → `forgotPassword` emails a reset code.
 *   2. Enter the code + a new password → `forgotPasswordConfirm`. On success we
 *      redirect to the login page (with a "password updated" note); on failure
 *      the error stays on screen.
 *
 * Mirrors LoginPage/RegisterPage's split layout so all auth screens feel alike.
 */
const ForgotPasswordPage = () => {
  const { t } = useTranslation();
  const {
    requestCode,
    confirmReset,
    cancel,
    resetError,
    pendingEmail,
    awaitingCode,
    done,
    requesting,
    confirming,
    error,
  } = useResetPassword();
  const navigate = useNavigate();

  useEffect(() => {
    if (done) navigate("/login", { state: { reset: true }, replace: true });
  }, [done, navigate]);

  return (
    <div className="fas" style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: 24, position: "relative" }}>
      <div style={{ position: "absolute", top: 0, left: 0, right: 0 }}><Breadcrumbs /></div>
      <div style={{ position: "absolute", top: 20, right: 20 }}>
        <LanguageSwitcher />
      </div>
      <div style={{ width: "100%", maxWidth: 880, display: "grid", gridTemplateColumns: "1fr 1fr", border: "1px solid var(--border)", borderRadius: 14, overflow: "hidden", background: "var(--card)" }}>
        {/* Brand panel */}
        <div style={{ padding: 32, background: "var(--bg2)", borderRight: "1px solid var(--border)", display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
          <div>
            <Link to="/" className="nav-logo" style={{ marginRight: 0 }}>FAS<span>·</span>AF</Link>
            <h1 style={{ fontFamily: "var(--head)", fontSize: 30, fontWeight: 900, lineHeight: 1, marginTop: 24 }}>
              {awaitingCode ? t("auth.resetTitle") : t("auth.forgotTitle")}{" "}
              <span className="green">{awaitingCode ? t("auth.resetTitleAccent") : t("auth.forgotTitleAccent")}</span>
            </h1>
            <p style={{ color: "var(--text2)", fontSize: 13, marginTop: 10, lineHeight: 1.6 }}>
              {awaitingCode ? t("auth.resetSubtitle") : t("auth.forgotSubtitle")}
            </p>
          </div>
        </div>

        {/* Form panel */}
        <div style={{ padding: 32 }}>
          {awaitingCode ? (
            <ResetPasswordForm
              email={pendingEmail}
              onSubmit={confirmReset}
              onCancel={cancel}
              error={error}
              loading={confirming}
              onChange={resetError}
            />
          ) : (
            <ForgotPasswordRequestForm
              onSubmit={requestCode}
              error={error}
              loading={requesting}
              onChange={resetError}
            />
          )}

          <div className="dd-sep" style={{ margin: "20px 0 14px" }} />
          <div style={{ fontSize: 12, color: "var(--text2)", textAlign: "center" }}>
            <Link to="/login" className="green" style={{ fontWeight: 700 }}>{t("auth.backToLogin")}</Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ForgotPasswordPage;
