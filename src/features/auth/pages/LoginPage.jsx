import { useEffect, useState } from "react";
import { useNavigate, useLocation, Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useAuth } from "../hooks/useAuth";
import { homeForRole, ROLES } from "../config/roles";
import { MOCK_USERS, DEMO_PASSWORD } from "../config/mockUsers";
import LoginForm from "../components/LoginForm";
import DemoAccountChip from "../components/DemoAccountChip";
import LanguageSwitcher from "../../../components/atoms/LanguageSwitcher";

/**
 * Public login. Validates against the mock directory via the auth slice. On
 * success, redirects to the location the user came from (if it was a protected
 * page) or to the role's default dashboard home.
 *
 * The platform-admin account is intentionally NOT listed in the demo shortcuts
 * — the hidden control panel is reached by knowing its route + credentials.
 */
const LoginPage = () => {
  const { t } = useTranslation();
  const { user, login, error, resetError, status } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [prefill, setPrefill] = useState(null);

  const from = location.state?.from?.pathname;

  useEffect(() => {
    if (user) navigate(from || homeForRole(user.role), { replace: true });
  }, [user, from, navigate]);

  const demoAccounts = MOCK_USERS.filter((u) => u.role !== ROLES.PLATFORM_ADMIN);

  return (
    <div className="fas" style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: 24, position: "relative" }}>
      <div style={{ position: "absolute", top: 20, right: 20 }}>
        <LanguageSwitcher />
      </div>
      <div style={{ width: "100%", maxWidth: 880, display: "grid", gridTemplateColumns: "1fr 1fr", border: "1px solid var(--border)", borderRadius: 14, overflow: "hidden", background: "var(--card)" }}>
        {/* Brand panel */}
        <div style={{ padding: 32, background: "linear-gradient(135deg,#02080f,#0a1830)", borderRight: "1px solid var(--border)", display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
          <div>
            <Link to="/" className="nav-logo" style={{ marginRight: 0 }}>FAS<span>·</span>AF</Link>
            <h1 style={{ fontFamily: "var(--head)", fontSize: 30, fontWeight: 900, lineHeight: 1, marginTop: 24 }}>
              {t("auth.title")} <span className="green">{t("auth.titleAccent")}</span>
            </h1>
            <p style={{ color: "var(--text2)", fontSize: 13, marginTop: 10, lineHeight: 1.6 }}>
              {t("auth.subtitle")}
            </p>
          </div>
          <div style={{ fontSize: 11, color: "var(--text3)" }}>
            {t("auth.demoPassword")} <span className="mn green">{DEMO_PASSWORD}</span>
          </div>
        </div>

        {/* Form panel */}
        <div style={{ padding: 32 }}>
          <LoginForm
            onSubmit={login}
            error={error ? t("auth.invalid") : null}
            loading={status === "loading"}
            prefill={prefill}
            onChange={resetError}
          />

          <div className="dd-sep" style={{ margin: "20px 0 14px" }} />
          <div className="ik" style={{ marginBottom: 8 }}>{t("auth.quickAccounts")}</div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>
            {demoAccounts.map((u) => (
              <DemoAccountChip
                key={u.id}
                avatar={u.avatar}
                label={u.role}
                title={u.email}
                onClick={() => { resetError(); setPrefill({ email: u.email, password: DEMO_PASSWORD }); }}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
