import { useEffect, useState } from "react";
import { useNavigate, useSearchParams, Link } from "react-router-dom";
import Breadcrumbs from "../../../components/molecules/Breadcrumbs";
import { useTranslation } from "react-i18next";
import { useRegister } from "../hooks/useRegister";
import RegisterForm from "../components/RegisterForm";
import { userExistsByEmail } from "../api/authApi";
import ConfirmSignUpForm from "../components/ConfirmSignUpForm";
import LanguageSwitcher from "../../../components/atoms/LanguageSwitcher";
import { registrationProfile } from "../config/roles";

/**
 * Public sign-up in two steps:
 *   1. Collect email, password and account type (userType, sent UPPERCASE) and
 *      create the account (`signUp`).
 *   2. The backend emails a confirmation code; the user enters it here
 *      (`signUpConfirm`). On success we redirect to the login page (with a
 *      "account confirmed" note); on failure the error stays on screen.
 *
 * Mirrors LoginPage's split layout so both screens feel like one flow.
 *
 * Integrado con los planes: `/register?plan=SCOUTS` preselecciona el perfil, y al
 * confirmar la cuenta el login continúa en el pago de ese plan
 * (`/login?next=/checkout?plan=SCOUTS`).
 */
const RegisterPage = () => {
  const { t } = useTranslation();
  const {
    register,
    confirm,
    cancel,
    resetError,
    pendingEmail,
    awaitingCode,
    confirmed,
    registering,
    confirming,
    error,
  } = useRegister();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const initial = registrationProfile(params.get("plan") ?? params.get("profile") ?? "")?.key ?? "";
  const [chosen, setChosen] = useState(initial);
  const submit = (values) => { setChosen(values.userType); return register(values); };

  useEffect(() => {
    if (!confirmed) return;
    const plan = registrationProfile(chosen)?.plan;
    const next = plan ? `?next=${encodeURIComponent(`/checkout?plan=${plan}`)}` : "";
    navigate(`/login${next}`, { state: { registered: true }, replace: true });
  }, [confirmed, chosen, navigate]);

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
              {awaitingCode ? t("auth.confirmTitle") : t("auth.registerTitle")}{" "}
              <span className="green">{awaitingCode ? t("auth.confirmTitleAccent") : t("auth.registerTitleAccent")}</span>
            </h1>
            <p style={{ color: "var(--text2)", fontSize: 13, marginTop: 10, lineHeight: 1.6 }}>
              {awaitingCode ? t("auth.confirmSubtitle") : t("auth.registerSubtitle")}
            </p>
          </div>
        </div>

        {/* Form panel */}
        <div style={{ padding: 32 }}>
          {awaitingCode ? (
            <ConfirmSignUpForm
              email={pendingEmail}
              onSubmit={confirm}
              onCancel={cancel}
              error={error}
              loading={confirming}
              onChange={resetError}
            />
          ) : (
            <>
              <RegisterForm
                checkEmailTaken={userExistsByEmail}
                onSubmit={submit}
                defaultProfile={initial}
                error={error}
                loading={registering}
                onChange={resetError}
              />
              <div className="dd-sep" style={{ margin: "20px 0 14px" }} />
              <div style={{ fontSize: 12, color: "var(--text2)", textAlign: "center" }}>
                {t("auth.haveAccount")}{" "}
                <Link to="/login" className="green" style={{ fontWeight: 700 }}>{t("auth.signIn")}</Link>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default RegisterPage;
