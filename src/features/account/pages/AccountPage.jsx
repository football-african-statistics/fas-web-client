import { useState } from "react";
import { useSelector } from "react-redux";
import { useTranslation } from "react-i18next";
import { IconText } from "../../../components/atoms/Icon";
import { Link } from "react-router-dom";
import DashboardTopbar from "../../dashboard/components/DashboardTopbar";
import DashSection from "../../dashboard/components/DashSection";
import DashField from "../../dashboard/components/DashField";
import DashInfoRow from "../../dashboard/components/DashInfoRow";
import { Card, CardBody } from "../../../components/atoms/Card";
import Badge from "../../../components/atoms/Badge";
import LanguageSwitcher from "../../../components/atoms/LanguageSwitcher";
import { useAuth } from "../../auth/hooks/useAuth";
import { ROLE_META } from "../../auth/config/roles";
import { selectApplications } from "../../../app/slices/dataSlice";
import { useUserSubscription } from "../../checkout/hooks/useCheckout";
import {
  useUpdateMyProfile,
  useChangePassword,
  useSetupMfa,
  useVerifyMfaSetup,
  useDisableMfa,
} from "../../auth/hooks/useAuthApi";
import { getIdToken, getAccessToken } from "../../../lib/authToken";
import { toDateInput } from "../../../lib/dateTime";

const STATUS_VARIANT = { pending: "gold", approved: "green", rejected: "red", active: "green" };
const SUB_STATUS_VARIANT = { ACTIVE: "green", PENDING_APPROVAL: "gold", EXPIRED: "dim", CANCELLED: "red" };

/** Separa "Nombre Apellidos" en { firstName, lastName }. */
const splitName = (full) => {
  const [firstName = "", ...rest] = String(full || "").trim().split(/\s+/);
  return { firstName, lastName: rest.join(" ") };
};

/**
 * Cuenta y seguridad — vista transversal para cualquier usuario autenticado.
 * Edición de perfil, seguridad (contraseña / MFA / idioma), gestión de
 * suscripción y estado de la solicitud de registro. Con sesión de la API es
 * todo real: perfil (myProfileUpdate), contraseña (passwordChange), MFA
 * (setupMfa → verifyMfaSetup / mfaDisable) y suscripción
 * (subscriptionProfileUser). Sin sesión (cuentas demo) los formularios no
 * persisten. La API no devuelve si el MFA está activo: se ofrecen ambas acciones.
 */
const AccountPage = () => {
  const { t } = useTranslation();
  const { user, role, logout } = useAuth();
  const meta = role ? ROLE_META[role] : null;
  const applications = useSelector(selectApplications);
  const myApplication = applications.find((a) => a.email === user?.email);
  const live = Boolean(getIdToken());
  // Suscripción real (subscriptionProfileUser) si hay sesión de la API (token Cognito).
  const sub = useUserSubscription({ enabled: live }).data;

  const [name, setName] = useState(user?.name || "");
  const [org, setOrg] = useState(user?.org || "");
  const [profile, setProfile] = useState(() => ({ ...splitName(user?.name), phone: "" }));
  const [passwords, setPasswords] = useState({ previousPassword: "", newPassword: "" });
  const [mfa, setMfa] = useState(false);
  const [mfaSecret, setMfaSecret] = useState(null);
  const [mfaCode, setMfaCode] = useState("");
  const [notice, setNotice] = useState(null); // { section, ok, text }

  const updateProfile = useUpdateMyProfile();
  const changePassword = useChangePassword();
  const setupMfa = useSetupMfa();
  const verifyMfaSetup = useVerifyMfaSetup();
  const disableMfa = useDisableMfa();

  /* Ejecuta una mutation con el accessToken y muestra el resultado en su sección. */
  const run = async (section, mutation, input, okText) => {
    setNotice(null);
    try {
      const res = await mutation.mutateAsync({ accessToken: getAccessToken(), ...input });
      if (res === false) setNotice({ section, ok: false, text: "The API did not apply the change." });
      else if (okText) setNotice({ section, ok: true, text: okText });
      return res;
    } catch (e) {
      setNotice({ section, ok: false, text: e.message });
      return null;
    }
  };

  const saveProfile = async (e) => {
    e.preventDefault();
    if (!live) {
      setNotice({ section: "profile", ok: true, text: "✓ Profile saved." });
      return;
    }
    const input = Object.fromEntries(
      Object.entries(profile).map(([k, v]) => [k, v.trim()]).filter(([, v]) => v),
    );
    await run("profile", updateProfile, input, "✓ Profile saved.");
  };

  const savePassword = async (e) => {
    e.preventDefault();
    if (!passwords.previousPassword || !passwords.newPassword) {
      setNotice({ section: "security", ok: false, text: "Enter your current and new password." });
      return;
    }
    const ok = await run("security", changePassword, passwords, "✓ Password updated.");
    if (ok) setPasswords({ previousPassword: "", newPassword: "" });
  };

  const startMfa = async () => {
    if (!live) {
      setMfa((v) => !v);
      return;
    }
    const res = await run("security", setupMfa, {});
    if (res?.secretCode) setMfaSecret(res.secretCode);
  };

  const confirmMfa = async () => {
    const res = await run("security", verifyMfaSetup, { code: mfaCode.trim() });
    if (res?.mfaEnabled) {
      setMfa(true);
      setMfaSecret(null);
      setMfaCode("");
      setNotice({ section: "security", ok: true, text: "✓ Two-factor authentication enabled." });
    }
  };

  const stopMfa = async () => {
    if (!window.confirm("Disable two-factor authentication?")) return;
    const ok = await run("security", disableMfa, {}, "Two-factor authentication disabled.");
    if (ok) setMfa(false);
  };

  const noticeFor = (section) => notice?.section === section && (
    <div role={notice.ok ? "status" : "alert"} style={{ marginTop: 10, fontSize: 12, color: notice.ok ? "var(--green)" : "var(--red)" }}>
      <IconText text={notice.text} size={13} />
    </div>
  );

  return (
    <>
      <DashboardTopbar title={t("account.title", "Account")} subtitle={user?.email} />

      <DashSection id="profile" title={t("sections.profile")} icon="👤">
        <Card><CardBody>
          <form onSubmit={saveProfile} className="dash-form">
            {live ? (
              <>
                <DashField label="First name"><input className="dash-input" value={profile.firstName} onChange={(e) => setProfile({ ...profile, firstName: e.target.value })} /></DashField>
                <DashField label="Last name"><input className="dash-input" value={profile.lastName} onChange={(e) => setProfile({ ...profile, lastName: e.target.value })} /></DashField>
                <DashField label="Email"><input className="dash-input" value={user?.email || ""} disabled /></DashField>
                <DashField label="Phone"><input className="dash-input" value={profile.phone} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} placeholder="+234…" /></DashField>
              </>
            ) : (
              <>
                <DashField label="Full name"><input className="dash-input" value={name} onChange={(e) => setName(e.target.value)} /></DashField>
                <DashField label="Email"><input className="dash-input" value={user?.email || ""} disabled /></DashField>
                <DashField label="Organisation"><input className="dash-input" value={org} onChange={(e) => setOrg(e.target.value)} placeholder="Club, agency…" /></DashField>
              </>
            )}
            <button type="submit" className="dash-btn dash-btn-g" disabled={updateProfile.isPending}>Save changes</button>
          </form>
          {noticeFor("profile")}
        </CardBody></Card>
      </DashSection>

      <DashSection id="security" title={t("account.security", "Security")} icon="🔒">
        <Card><CardBody>
          <form className="dash-form" onSubmit={savePassword}>
            <DashField label="Current password">
              <input type="password" className="dash-input" placeholder="••••••••" autoComplete="current-password"
                value={passwords.previousPassword} onChange={(e) => setPasswords({ ...passwords, previousPassword: e.target.value })} />
            </DashField>
            <DashField label="New password">
              <input type="password" className="dash-input" placeholder="••••••••" autoComplete="new-password"
                value={passwords.newPassword} onChange={(e) => setPasswords({ ...passwords, newPassword: e.target.value })} />
            </DashField>
            <button type="submit" className="dash-btn dash-btn-o" disabled={!live || changePassword.isPending}>Update password</button>
          </form>
          <div style={{ marginTop: 8 }}>
            <DashInfoRow label="Two-factor auth (MFA)">
              <span style={{ display: "inline-flex", gap: 6 }}>
                <button type="button" className={`dash-btn ${mfa ? "dash-btn-g" : "dash-btn-o"}`} onClick={startMfa} disabled={setupMfa.isPending || Boolean(mfaSecret)}>
                  {mfa ? "Enabled" : "Enable"}
                </button>
                {live && (
                  <button type="button" className="dash-btn dash-btn-r" onClick={stopMfa} disabled={disableMfa.isPending}>Disable</button>
                )}
              </span>
            </DashInfoRow>
            {mfaSecret && (
              <div className="dash-form" style={{ marginTop: 8 }}>
                <div style={{ fontSize: 12, color: "var(--text2)" }}>
                  Add this key to your authenticator app, then enter the 6-digit code it shows:
                  <div className="mn" style={{ marginTop: 6, wordBreak: "break-all", color: "var(--text)" }}>{mfaSecret}</div>
                </div>
                <DashField label="Verification code">
                  <input className="dash-input" inputMode="numeric" autoComplete="one-time-code" value={mfaCode} onChange={(e) => setMfaCode(e.target.value)} placeholder="123456" />
                </DashField>
                <div style={{ display: "flex", gap: 8 }}>
                  <button type="button" className="dash-btn dash-btn-g" onClick={confirmMfa} disabled={!mfaCode.trim() || verifyMfaSetup.isPending}>Verify</button>
                  <button type="button" className="dash-btn dash-btn-o" onClick={() => { setMfaSecret(null); setMfaCode(""); }}>Cancel</button>
                </div>
              </div>
            )}
            <DashInfoRow label="Language"><LanguageSwitcher /></DashInfoRow>
          </div>
          {noticeFor("security")}
        </CardBody></Card>
      </DashSection>

      <DashSection id="subscription" title={t("sections.billing")} icon="💳">
        <Card><CardBody>
          {sub ? (
            <>
              <DashInfoRow label="Current plan">{sub.plan?.name ?? "—"}{sub.plan ? ` · €${sub.plan.priceAnnual}/yr` : ""}</DashInfoRow>
              <DashInfoRow label="Status"><Badge variant={SUB_STATUS_VARIANT[sub.status] ?? "dim"}>{sub.status}</Badge></DashInfoRow>
              <DashInfoRow label={sub.autoRenew ? "Renews" : "Ends"}>{toDateInput(sub.endDate)}</DashInfoRow>
              <DashInfoRow label="Access">
                {sub.plan?.hasContactAccess ? "Contacts" : "—"}{sub.plan?.hasTransferAccess ? " · Transfers" : ""}
              </DashInfoRow>
            </>
          ) : (
            <>
              <DashInfoRow label="Current plan">{meta?.label || "—"}</DashInfoRow>
              <DashInfoRow label="Status"><Badge variant="green">Active</Badge></DashInfoRow>
              <DashInfoRow label="Renews">2026-12-31</DashInfoRow>
            </>
          )}
          <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
            <Link to="/membership" className="dash-btn dash-btn-g" style={{ textDecoration: "none" }}>Change plan</Link>
            <button type="button" className="dash-btn dash-btn-o">Download invoices</button>
            <button type="button" className="dash-btn dash-btn-r">Cancel subscription</button>
          </div>
        </CardBody></Card>
      </DashSection>

      {myApplication && (
        <DashSection id="application" title={t("account.application", "My application")} icon="📋">
          <Card><CardBody>
            <DashInfoRow label="Role">{myApplication.role}</DashInfoRow>
            <DashInfoRow label="Documents">{myApplication.docs.join(", ") || "—"}</DashInfoRow>
            <DashInfoRow label="Status"><Badge variant={STATUS_VARIANT[myApplication.status]}>{myApplication.status}</Badge></DashInfoRow>
          </CardBody></Card>
        </DashSection>
      )}

      <DashSection id="danger" title={t("account.dangerZone", "Danger zone")} icon="⚠️">
        <Card><CardBody>
          <div style={{ display: "flex", gap: 8 }}>
            <button type="button" className="dash-btn dash-btn-o" onClick={logout}>Log out</button>
            <button type="button" className="dash-btn dash-btn-r">Delete account</button>
          </div>
        </CardBody></Card>
      </DashSection>
    </>
  );
};

export default AccountPage;
