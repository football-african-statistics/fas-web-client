import { useTranslation } from "react-i18next";
import DashboardTopbar from "../components/DashboardTopbar";
import DashSection from "../components/DashSection";
import DashStats from "../components/DashStats";
import DashAction from "../components/DashAction";
import DashInfoRow from "../components/DashInfoRow";
import { Card, CardBody } from "../../../components/atoms/Card";
import Badge from "../../../components/atoms/Badge";
import { useAuth } from "../../auth/hooks/useAuth";

/** Academy panel: prospects, age groups, development tracking. */
const AcademyDashboard = () => {
  const { t } = useTranslation();
  const { user } = useAuth();

  return (
    <>
      <DashboardTopbar title={t("dash.titles.academy")} subtitle={`${user?.name} · ${user?.org}`} />

      <DashSection id="overview" title={t("sections.overview")} icon="bar-chart-3">
        <DashStats items={[
          { value: "180", label: t("sections.prospects") },
          { value: "6", label: t("sections.ageGroups"), variant: "blue" },
          { value: "12", label: "Promoted", variant: "green" },
          { value: "9", label: "Coaches", variant: "white" },
        ]} />
      </DashSection>

      <DashSection id="profile" title={t("sections.academyProfile")} icon="graduation-cap"
        actions={<DashAction permission="profile:edit">{t("actions.editAcademy")}</DashAction>}>
        <Card><CardBody>
          <div style={{ fontFamily: "var(--head)", fontSize: 24, fontWeight: 900 }}>{user?.name}</div>
          <div style={{ marginTop: 8, display: "flex", gap: 6 }}>
            <Badge variant="blue">{user?.org}</Badge><Badge variant="green">Accredited</Badge>
          </div>
        </CardBody></Card>
      </DashSection>

      <DashSection id="roster" title={t("sections.prospects")} icon="users"
        actions={<DashAction permission="roster:manage">{t("actions.addProspect")}</DashAction>}>
        <Card><CardBody>
          <DashInfoRow label="Scholarship">64</DashInfoRow>
          <DashInfoRow label="Trial">38</DashInfoRow>
          <DashInfoRow label="Watchlist">78</DashInfoRow>
        </CardBody></Card>
      </DashSection>

      <DashSection id="squad" title={t("sections.ageGroups")} icon="baby"
        actions={<DashAction permission="squad:manage" variant="o">{t("actions.manageGroups")}</DashAction>}>
        <Card><CardBody style={{ color: "var(--text2)", fontSize: 12 }}>U8 · U10 · U12 · U14 · U17 · U19</CardBody></Card>
      </DashSection>

      <DashSection id="analytics" title={t("sections.development")} icon="trending-up"
        actions={<DashAction permission="analytics:view" variant="o">{t("actions.viewProgress")}</DashAction>}>
        <Card><CardBody style={{ color: "var(--text2)", fontSize: 12 }}>Avg growth +12% · 12 players signed by pro clubs this year.</CardBody></Card>
      </DashSection>

      <DashSection id="billing" title={t("sections.billing")} icon="credit-card"
        actions={<DashAction permission="billing:manage" variant="o">{t("actions.managePlan")}</DashAction>}>
        <Card><CardBody>
          <DashInfoRow label="Plan">Academies · €50/yr</DashInfoRow>
          <DashInfoRow label="Status"><Badge variant="green">Active</Badge></DashInfoRow>
        </CardBody></Card>
      </DashSection>
    </>
  );
};

export default AcademyDashboard;
