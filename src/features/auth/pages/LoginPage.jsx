import { useEffect } from "react";
import { useNavigate, useLocation, Link } from "react-router-dom";
import Breadcrumbs from "../../../components/molecules/Breadcrumbs";
import { useTranslation } from "react-i18next";
import { useAuth } from "../hooks/useAuth";
import { useRealLogin } from "../hooks/useRealLogin";
import { homeForRole, isInternalRole } from "../config/roles";
import { MOCK_AUTH_ENABLED, MOCK_USERS, DEMO_PASSWORD } from "../config/mockUsers";
import LoginForm from "../components/LoginForm";
import MfaForm from "../components/MfaForm";
import DemoAccountChip from "../components/DemoAccountChip";
import LanguageSwitcher from "../../../components/atoms/LanguageSwitcher";

/**
 * Public login. The main form authenticates against the real Cognito backend
 * (with an MFA code step when the account requires it) and bridges the result
 * into the auth slice. The quick-account chips still log in instantly via the
 * mock directory, so the persona dashboards (coach/player/…) — which the
 * backend can't authenticate — remain reachable.
 *
 * On success (either path) it redirects to where the user came from (if it was
 * a protected page) or to the role's default home.
 *
 * The platform-admin account is intentionally NOT listed in the demo shortcuts
 * — the hidden control panel is reached by knowing its route + credentials.
 */
const LoginPage = () => {
  const { t } = useTranslation();
  const { user, login } = useAuth(); // mock login for the demo chips
  const realLogin = useRealLogin(); // real Cognito login (+ MFA)
  const navigate = useNavigate();
  const location = useLocation();

  // Adónde volver: la página protegida de origen o `?next=` (p. ej. el pago del plan
  // elegido al registrarse). Solo rutas internas ("/…", nunca "//otro-sitio").
  const nextParam = new URLSearchParams(location.search).get("next");
  const safeNext = nextParam && /^\/(?!\/)/.test(nextParam) ? nextParam : null;
  const from = location.state?.from ? `${location.state.from.pathname}${location.state.from.search ?? ""}` : safeNext;

  useEffect(() => {
    if (user) navigate(from || homeForRole(user.role), { replace: true });
  }, [user, from, navigate]);

  // Las cuentas internas (admin/operador/editores) no se exponen como acceso
  // rápido; se usan solo en tests/Storybook.
  const demoAccounts = MOCK_AUTH_ENABLED
    ? MOCK_USERS.filter((u) => !isInternalRole(u.role))
    : [];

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
              {t("auth.title")} <span className="green">{t("auth.titleAccent")}</span>
            </h1>
            <p style={{ color: "var(--text2)", fontSize: 13, marginTop: 10, lineHeight: 1.6 }}>
              {t("auth.subtitle")}
            </p>
          </div>
          {MOCK_AUTH_ENABLED && (
            <div style={{ fontSize: "var(--fs-sm)", color: "var(--text3)" }}>
              {t("auth.demoPassword")} <span className="mn green">{DEMO_PASSWORD}</span>
            </div>
          )}
        </div>

        {/* Form panel */}
        <div style={{ padding: 32 }}>
          {(location.state?.registered || location.state?.reset) && (
            <div role="status" style={{ marginBottom: 16, padding: "9px 12px", borderRadius: 6, background: "rgba(46,196,132,.12)", border: "1px solid rgba(46,196,132,.35)", color: "var(--green)", fontSize: 12 }}>
              {location.state?.reset ? t("auth.resetSuccess") : t("auth.registeredSuccess")}
            </div>
          )}
          {realLogin.mfaRequired ? (
            <MfaForm
              email={realLogin.pendingEmail}
              onSubmit={realLogin.verifyMfa}
              onCancel={realLogin.cancelMfa}
              error={realLogin.error}
              loading={realLogin.loading}
              onChange={realLogin.resetError}
            />
          ) : (
            <LoginForm
              onSubmit={realLogin.signIn}
              error={realLogin.error}
              loading={realLogin.loading}
              onChange={realLogin.resetError}
            />
          )}

          {!realLogin.mfaRequired && (
            <div style={{ marginTop: 16, fontSize: 12, color: "var(--text2)", textAlign: "center", display: "grid", gap: 6 }}>
              <Link to="/forgot-password" className="green" style={{ fontWeight: 700 }}>{t("auth.forgotLink")}</Link>
              <div>
                {t("auth.noAccount")}{" "}
                <Link to="/membership" className="green" style={{ fontWeight: 700 }}>{t("auth.register")}</Link>
              </div>
            </div>
          )}

          {MOCK_AUTH_ENABLED && (
            <>
              <div className="dd-sep" style={{ margin: "20px 0 14px" }} />
              <div className="ik" style={{ marginBottom: 8 }}>{t("auth.quickAccounts")}</div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>
                {demoAccounts.map((u) => (
                  <DemoAccountChip
                    key={u.id}
                    avatar={u.avatar}
                    label={u.role}
                    title={u.email}
                    onClick={() => login(u.email, DEMO_PASSWORD)}
                  />
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
