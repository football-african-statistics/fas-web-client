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
import { selectPlayers, selectClubs, addPlayer, removePlayer } from "../../../app/slices/dataSlice";

/** Coach panel: manage the squad of the club they are assigned to. */
const CoachDashboard = () => {
  const { t } = useTranslation();
  const { user } = useAuth();
  const dispatch = useDispatch();
  const allPlayers = useSelector(selectPlayers);
  const clubs = useSelector(selectClubs);

  const club = clubs.find((c) => c.coachEmail === user?.email) || null;
  const squad = club ? allPlayers.filter((p) => p.clubId === club.id) : [];

  return (
    <>
      <DashboardTopbar title={t("dash.titles.coach")} subtitle={club ? club.name : user?.org} />

      <DashSection id="overview" title={t("sections.overview")} icon="📊">
        <DashStats items={[
          { value: squad.length, label: t("sections.squad") },
          { value: "18", label: "Wins", variant: "green" },
          { value: "4", label: "Draws", variant: "gold" },
          { value: "1.9", label: "PPG", variant: "white" },
        ]} />
      </DashSection>

      <DashSection id="profile" title={t("sections.profile")} icon="👤"
        actions={<DashAction permission="profile:edit">{t("actions.editProfile")}</DashAction>}>
        <Card><CardBody>
          <div style={{ fontFamily: "var(--head)", fontSize: 24, fontWeight: 900 }}>{user?.name}</div>
          <div style={{ marginTop: 8, display: "flex", gap: 6 }}>
            <Badge variant="gold">Head Coach</Badge><Badge variant="green">CAF Pro Licence</Badge>
          </div>
        </CardBody></Card>
      </DashSection>

      <DashSection id="squad" title={t("sections.squad")} icon="👥">
        {club ? (
          <Card><CardBody>
            <EntityForm
              submitLabel={t("actions.addPlayer")}
              onSubmit={(v) => dispatch(addPlayer({ ...v, clubId: club.id }))}
              fields={[
                { name: "name", label: "Player name", required: true },
                { name: "position", label: "Position", placeholder: "FW / MF / DF / GK" },
                { name: "number", label: "Shirt number", type: "number" },
                { name: "accountEmail", label: "Link to player account (email)", type: "email", placeholder: "optional" },
              ]}
            />
          </CardBody></Card>
        ) : (
          <div className="dash-empty">No club is linked to {user?.email}. Ask the platform admin to assign you as a coach.</div>
        )}
        <Card style={{ overflowX: "auto" }}>
          <EntityTable
            rows={squad}
            onDelete={(r) => dispatch(removePlayer(r.id))}
            deletePermission="squad:manage"
            empty="No players in the squad yet."
            columns={[
              { key: "name", label: "Player" },
              { key: "position", label: "Pos", align: "center" },
              { key: "number", label: "#", align: "center" },
            ]}
          />
        </Card>
      </DashSection>

      <DashSection id="matches" title={t("sections.matchLog")} icon="📅">
        <Card><CardBody>
          <DashInfoRow label="vs Morocco · 14 Jun"><span className="green">W 2–1</span></DashInfoRow>
          <DashInfoRow label="vs Egypt · 09 Jun">D 1–1</DashInfoRow>
        </CardBody></Card>
      </DashSection>

      <DashSection id="stats" title={t("sections.performance")} icon="📈"
        actions={<DashAction permission="stats:edit" variant="o">{t("actions.logTraining")}</DashAction>}>
        <Card><CardBody style={{ color: "var(--text2)", fontSize: 12 }}>Possession 58% · xG 1.8 · Clean sheets 9</CardBody></Card>
      </DashSection>

      <DashSection id="documents" title={t("sections.licences")} icon="🎖"
        actions={<DashAction permission="documents:manage" variant="o">{t("actions.uploadLicence")}</DashAction>}>
        <Card><CardBody>
          <DashInfoRow label="CAF Pro Licence"><Badge variant="green">Verified</Badge></DashInfoRow>
          <DashInfoRow label="First-aid cert"><Badge variant="gold">Expiring</Badge></DashInfoRow>
        </CardBody></Card>
      </DashSection>

      <DashSection id="billing" title={t("sections.billing")} icon="💳"
        actions={<DashAction permission="billing:manage" variant="o">{t("actions.managePlan")}</DashAction>}>
        <Card><CardBody>
          <DashInfoRow label="Plan">Coach · €15/yr</DashInfoRow>
          <DashInfoRow label="Status"><Badge variant="green">Active</Badge></DashInfoRow>
        </CardBody></Card>
      </DashSection>
    </>
  );
};

export default CoachDashboard;
