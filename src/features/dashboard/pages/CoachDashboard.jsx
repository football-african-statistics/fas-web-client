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
import { useMyCoach } from "../../coaching/hooks/useCoaching";
import { usePlayers } from "../../players/hooks/usePlayers";
import { useTeam } from "../../teams/hooks/useTeams";
import { getIdToken } from "../../../lib/authToken";
import { fullName } from "../../../lib/entityFormat";

/**
 * Coach panel: manage the squad of the club they are assigned to.
 *
 * Con sesión de la API, el perfil es la ficha de entrenador que el admin
 * vinculó a la cuenta (myCoach) y la plantilla son los jugadores reales de su
 * equipo actual (solo lectura). Sin ficha vinculada se usa el club de
 * demostración por email (dataSlice). Resultados, rendimiento y licencias siguen mock.
 */
const CoachDashboard = () => {
  const { t } = useTranslation();
  const { user } = useAuth();
  const dispatch = useDispatch();
  const allPlayers = useSelector(selectPlayers);
  const clubs = useSelector(selectClubs);

  const myCoach = useMyCoach({ enabled: Boolean(getIdToken()) });
  const apiCoach = myCoach.data ?? null;
  const apiTeam = useTeam(apiCoach?.currentTeamId).data;
  const apiPlayers = usePlayers({ page: 1, limit: 1000 });
  const apiSquad = apiCoach?.currentTeamId
    ? (apiPlayers.data?.items ?? []).filter((p) => p.teamId === apiCoach.currentTeamId)
    : [];

  const club = clubs.find((c) => c.coachEmail === user?.email) || null;
  const squad = club ? allPlayers.filter((p) => p.clubId === club.id) : [];

  return (
    <>
      <DashboardTopbar title={t("dash.titles.coach")} subtitle={apiCoach ? (apiTeam?.name ?? user?.org) : (club ? club.name : user?.org)} />

      <DashSection id="overview" title={t("sections.overview")} icon="bar-chart-3">
        <DashStats items={[
          { value: apiCoach ? apiSquad.length : squad.length, label: t("sections.squad") },
          { value: "18", label: "Wins", variant: "green" },
          { value: "4", label: "Draws", variant: "gold" },
          { value: "1.9", label: "PPG", variant: "white" },
        ]} />
      </DashSection>

      <DashSection id="profile" title={t("sections.profile")} icon="user"
        actions={<DashAction permission="profile:edit">{t("actions.editProfile")}</DashAction>}>
        <Card><CardBody>
          <div style={{ fontFamily: "var(--head)", fontSize: 24, fontWeight: 900 }}>{apiCoach ? fullName(apiCoach) : user?.name}</div>
          <div style={{ marginTop: 8, display: "flex", gap: 6 }}>
            <Badge variant="gold">Head Coach</Badge><Badge variant="green">{apiCoach?.licenseType || "CAF Pro Licence"}</Badge>
          </div>
          {apiCoach && (
            <div style={{ marginTop: 12 }}>
              <DashInfoRow label="Team">{apiTeam?.name || "—"}</DashInfoRow>
              <DashInfoRow label="Nationality">{apiCoach.nationality || "—"}</DashInfoRow>
              <DashInfoRow label="Languages">{apiCoach.languages?.join(", ") || "—"}</DashInfoRow>
              <DashInfoRow label="Assistant">{apiCoach.assistantName || "—"}</DashInfoRow>
            </div>
          )}
        </CardBody></Card>
      </DashSection>

      <DashSection id="squad" title={t("sections.squad")} icon="users">
        {apiCoach ? (
          <Card style={{ overflowX: "auto" }}>
            <EntityTable
              rows={apiSquad.map((p) => ({ ...p, name: fullName(p) }))}
              empty={apiCoach.currentTeamId ? "No players registered with your team yet." : "You are not assigned to a team yet."}
              columns={[
                { key: "name", label: "Player" },
                { key: "position", label: "Pos", align: "center" },
                { key: "shirtNumber", label: "#", align: "center" },
              ]}
            />
          </Card>
        ) : (<>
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
        </>)}
      </DashSection>

      <DashSection id="matches" title={t("sections.matchLog")} icon="calendar">
        <Card><CardBody>
          <DashInfoRow label="vs Morocco · 14 Jun"><span className="green">W 2–1</span></DashInfoRow>
          <DashInfoRow label="vs Egypt · 09 Jun">D 1–1</DashInfoRow>
        </CardBody></Card>
      </DashSection>

      <DashSection id="stats" title={t("sections.performance")} icon="trending-up"
        actions={<DashAction permission="stats:edit" variant="o">{t("actions.logTraining")}</DashAction>}>
        <Card><CardBody style={{ color: "var(--text2)", fontSize: 12 }}>Possession 58% · xG 1.8 · Clean sheets 9</CardBody></Card>
      </DashSection>

      <DashSection id="documents" title={t("sections.licences")} icon="medal"
        actions={<DashAction permission="documents:manage" variant="o">{t("actions.uploadLicence")}</DashAction>}>
        <Card><CardBody>
          <DashInfoRow label="CAF Pro Licence"><Badge variant="green">Verified</Badge></DashInfoRow>
          <DashInfoRow label="First-aid cert"><Badge variant="gold">Expiring</Badge></DashInfoRow>
        </CardBody></Card>
      </DashSection>

      <DashSection id="billing" title={t("sections.billing")} icon="credit-card"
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
