import { useTranslation } from "react-i18next";
import DashboardTopbar from "../components/DashboardTopbar";
import DashSection from "../components/DashSection";
import DashStats from "../components/DashStats";
import { Card, CardBody } from "../../../components/atoms/Card";
import { useAuth } from "../../auth/hooks/useAuth";

/**
 * Agent panel. The backend does not expose agent clients/offers/transfers yet,
 * so this panel shows empty states instead of demo data.
 */
const AgentDashboard = () => {
  const { t } = useTranslation();
  const { user } = useAuth();

  return (
    <>
      <DashboardTopbar title={t("dash.titles.agent")} subtitle={`${user?.name} · ${user?.org}`} />

      <DashSection id="overview" title={t("sections.overview")} icon="bar-chart-3">
        <DashStats items={[
          { value: "—", label: t("sections.clients") },
          { value: "—", label: t("sections.offers"), variant: "gold" },
          { value: "—", label: t("sections.deals"), variant: "green" },
          { value: "—", label: "Portfolio", variant: "white" },
        ]} />
      </DashSection>

      <DashSection id="profile" title={t("sections.profile")} icon="user">
        <Card><CardBody>
          <div style={{ fontFamily: "var(--head)", fontSize: 24, fontWeight: 900 }}>{user?.name}</div>
        </CardBody></Card>
      </DashSection>

      <DashSection id="clients" title={t("sections.clients")} icon="briefcase">
        <Card><CardBody>
          <div className="dash-empty">
            {t("dash.agent.noClients", "Agent client management is not available in the backend yet.")}
          </div>
        </CardBody></Card>
      </DashSection>

      <DashSection id="offers" title={t("sections.offers")} icon="inbox">
        <Card><CardBody>
          <div className="dash-empty">
            {t("dash.agent.noOffers", "No offers available.")}
          </div>
        </CardBody></Card>
      </DashSection>

      <DashSection id="billing" title={t("sections.billing")} icon="credit-card">
        <Card><CardBody>
          <div className="dash-empty">{t("dash.noBillingData", "No billing information available from the backend yet.")}</div>
        </CardBody></Card>
      </DashSection>
    </>
  );
};

export default AgentDashboard;
