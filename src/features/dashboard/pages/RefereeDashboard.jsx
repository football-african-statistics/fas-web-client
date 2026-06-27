import { useSelector, useDispatch } from "react-redux";
import { useTranslation } from "react-i18next";
import DashboardTopbar from "../components/DashboardTopbar";
import DashSection from "../components/DashSection";
import DashStats from "../components/DashStats";
import DashAction from "../components/DashAction";
import DashInfoRow from "../components/DashInfoRow";
import EntityForm from "../components/EntityForm";
import EntityTable from "../components/EntityTable";
import { Card, CardBody } from "../../../components/atoms/Card";
import Badge from "../../../components/atoms/Badge";
import { useAuth } from "../../auth/hooks/useAuth";
import { selectAppointments, addAppointment, removeAppointment } from "../../../app/slices/dataSlice";

/** Referee panel: availability, appointments (own match assignments), certs. */
const RefereeDashboard = () => {
  const { t } = useTranslation();
  const { user } = useAuth();
  const dispatch = useDispatch();
  const appointments = useSelector(selectAppointments);
  const mine = appointments.filter((a) => a.refereeEmail === user?.email);

  return (
    <>
      <DashboardTopbar title={t("dash.titles.referee")} subtitle={user?.org} />

      <DashSection id="overview" title={t("sections.overview")} icon="📊">
        <DashStats items={[
          { value: mine.length, label: t("sections.appointments") },
          { value: "118", label: "Yellow cards", variant: "gold" },
          { value: "6", label: "Red cards", variant: "red" },
          { value: "8.6", label: "Rating", variant: "white" },
        ]} />
      </DashSection>

      <DashSection id="profile" title={t("sections.profile")} icon="👤"
        actions={<DashAction permission="profile:edit">{t("actions.editProfile")}</DashAction>}>
        <Card><CardBody>
          <div style={{ fontFamily: "var(--head)", fontSize: 24, fontWeight: 900 }}>{user?.name}</div>
          <div style={{ marginTop: 8, display: "flex", gap: 6 }}>
            <Badge variant="gold">FIFA Elite</Badge><Badge variant="green">Active</Badge>
          </div>
        </CardBody></Card>
      </DashSection>

      <DashSection id="availability" title={t("sections.availability")} icon="🗓"
        actions={<DashAction permission="availability:manage">{t("actions.setAvailability")}</DashAction>}>
        <Card><CardBody>
          <DashInfoRow label="This week"><Badge variant="green">Available</Badge></DashInfoRow>
          <DashInfoRow label="Travel radius">National</DashInfoRow>
        </CardBody></Card>
      </DashSection>

      <DashSection id="matches" title={t("sections.appointments")} icon="📅">
        <Card><CardBody>
          <EntityForm
            submitLabel={t("actions.addAppointment")}
            onSubmit={(v) => dispatch(addAppointment({ ...v, refereeEmail: user.email }))}
            fields={[
              { name: "match", label: "Match", required: true, placeholder: "Home vs Away" },
              { name: "date", label: "Date", placeholder: "2026-06-20" },
              { name: "role", label: "Role", type: "select", options: [
                { value: "Center", label: "Center" }, { value: "AR1", label: "Assistant 1" },
                { value: "AR2", label: "Assistant 2" }, { value: "VAR", label: "VAR" }, { value: "4th", label: "4th official" },
              ] },
            ]}
          />
        </CardBody></Card>
        <Card style={{ overflowX: "auto" }}>
          <EntityTable
            rows={mine}
            onDelete={(r) => dispatch(removeAppointment(r.id))}
            deletePermission="availability:manage"
            empty="No appointments yet — add one above."
            columns={[
              { key: "match", label: "Match" },
              { key: "date", label: "Date", align: "center" },
              { key: "role", label: "Role", align: "center", render: (r) => <Badge variant="gold">{r.role}</Badge> },
            ]}
          />
        </Card>
      </DashSection>

      <DashSection id="documents" title={t("sections.certifications")} icon="🎖"
        actions={<DashAction permission="documents:manage" variant="o">{t("actions.uploadCertificate")}</DashAction>}>
        <Card><CardBody>
          <DashInfoRow label="FIFA badge 2025"><Badge variant="green">Verified</Badge></DashInfoRow>
          <DashInfoRow label="Fitness test"><Badge variant="green">Passed</Badge></DashInfoRow>
        </CardBody></Card>
      </DashSection>

      <DashSection id="billing" title={t("sections.billing")} icon="💳"
        actions={<DashAction permission="billing:manage" variant="o">{t("actions.managePlan")}</DashAction>}>
        <Card><CardBody>
          <DashInfoRow label="Plan">Referee · €15/yr</DashInfoRow>
          <DashInfoRow label="Status"><Badge variant="green">Active</Badge></DashInfoRow>
        </CardBody></Card>
      </DashSection>
    </>
  );
};

export default RefereeDashboard;
