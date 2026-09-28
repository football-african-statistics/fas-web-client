import { useState } from "react";
import { useSelector } from "react-redux";
import { useTranslation } from "react-i18next";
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
import { getIdToken } from "../../../lib/authToken";
import { toDateInput } from "../../../lib/dateTime";

const STATUS_VARIANT = { pending: "gold", approved: "green", rejected: "red", active: "green" };
const SUB_STATUS_VARIANT = { ACTIVE: "green", PENDING_APPROVAL: "gold", EXPIRED: "dim", CANCELLED: "red" };

/**
 * Cuenta y seguridad — vista transversal para cualquier usuario autenticado.
 * Edición de perfil, seguridad (contraseña / MFA / idioma), gestión de
 * suscripción y estado de la solicitud de registro. La suscripción es real
 * (subscriptionProfileUser) cuando hay sesión de la API; el resto es mock: los
 * "guardar" no persisten aún (la API no expone mutaciones de perfil/contraseña).
 */
const AccountPage = () => {
  const { t } = useTranslation();
  const { user, role, logout } = useAuth();
  const meta = role ? ROLE_META[role] : null;
  const applications = useSelector(selectApplications);
  const myApplication = applications.find((a) => a.email === user?.email);
  // Suscripción real (subscriptionProfileUser) si hay sesión de la API (token Cognito).
  const sub = useUserSubscription({ enabled: Boolean(getIdToken()) }).data;

  const [name, setName] = useState(user?.name || "");
  const [org, setOrg] = useState(user?.org || "");
  const [saved, setSaved] = useState(false);
  const [mfa, setMfa] = useState(false);

  const saveProfile = (e) => {
    e.preventDefault();
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  return (
    <>
      <DashboardTopbar title={t("account.title", "Account")} subtitle={user?.email} />

      <DashSection id="profile" title={t("sections.profile")} icon="👤">
        <Card><CardBody>
          <form onSubmit={saveProfile} className="dash-form">
            <DashField label="Full name"><input className="dash-input" value={name} onChange={(e) => setName(e.target.value)} /></DashField>
            <DashField label="Email"><input className="dash-input" value={user?.email || ""} disabled /></DashField>
            <DashField label="Organisation"><input className="dash-input" value={org} onChange={(e) => setOrg(e.target.value)} placeholder="Club, agency…" /></DashField>
            <button type="submit" className="dash-btn dash-btn-g">Save changes</button>
          </form>
          {saved && <div role="status" style={{ marginTop: 10, color: "var(--green)", fontSize: 12 }}>✓ Profile saved.</div>}
        </CardBody></Card>
      </DashSection>

      <DashSection id="security" title={t("account.security", "Security")} icon="🔒">
        <Card><CardBody>
          <div className="dash-form">
            <DashField label="Current password"><input type="password" className="dash-input" placeholder="••••••••" /></DashField>
            <DashField label="New password"><input type="password" className="dash-input" placeholder="••••••••" /></DashField>
            <button type="button" className="dash-btn dash-btn-o">Update password</button>
          </div>
          <div style={{ marginTop: 8 }}>
            <DashInfoRow label="Two-factor auth (MFA)">
              <button type="button" className={`dash-btn ${mfa ? "dash-btn-g" : "dash-btn-o"}`} onClick={() => setMfa((v) => !v)}>
                {mfa ? "Enabled" : "Enable"}
              </button>
            </DashInfoRow>
            <DashInfoRow label="Language"><LanguageSwitcher /></DashInfoRow>
          </div>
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
