import { useTranslation } from "react-i18next";
import DashboardTopbar from "../components/DashboardTopbar";
import DashSection from "../components/DashSection";
import DashStats from "../components/DashStats";
import DashAction from "../components/DashAction";
import DashInfoRow from "../components/DashInfoRow";
import EntityTable from "../components/EntityTable";
import { Card, CardBody } from "../../../components/atoms/Card";
import Badge from "../../../components/atoms/Badge";
import { useAuth } from "../../auth/hooks/useAuth";
import { useMyCoach } from "../../coaching/hooks/useCoaching";
import { usePlayers } from "../../players/hooks/usePlayers";
import { useTeam } from "../../teams/hooks/useTeams";
import { getIdToken } from "../../../lib/authToken";
import { fullName } from "../../../lib/entityFormat";

/**
 * Coach panel: real coach profile linked to the account (myCoach) and the
 * roster of the team it currently coaches. No mock/demo fallback: without a
 * linked profile the panel shows an empty state.
 */
const CoachDashboard = () => {
  const { t } = useTranslation();
  const { user } = useAuth();

  const myCoach = useMyCoach({ enabled: Boolean(getIdToken()) });
  const apiCoach = myCoach.data ?? null;
  const apiTeam = useTeam(apiCoach?.currentTeamId).data;
  const apiPlayers = usePlayers({ page: 1, limit: 1000 });
  const apiSquad = apiCoach?.currentTeamId
    ? (apiPlayers.data?.items ?? []).filter((p) => p.teamId === apiCoach.currentTeamId)
    : [];

  return (
    <>
      <DashboardTopbar title={t("dash.titles.coach")} subtitle={apiCoach ? (apiTeam?.name ?? user?.org) : user?.org} />

      <DashSection id="overview" title={t("sections.overview")} icon="bar-chart-3">
        <DashStats items={[
          { value: apiCoach ? apiSquad.length : "—", label: t("sections.squad") },
          { value: apiCoach?.currentTeamId ? (apiTeam?.name ?? "—") : "—", label: "Team", variant: "blue" },
          { value: apiCoach?.licenseType || "—", label: "Licence", variant: "gold" },
          { value: apiCoach?.isActive ? "Active" : (apiCoach ? "Inactive" : "—"), label: "Status", variant: apiCoach?.isActive ? "green" : "white" },
        ]} />
      </DashSection>

      <DashSection id="profile" title={t("sections.profile")} icon="user"
        actions={<DashAction permission="profile:edit">{t("actions.editProfile")}</DashAction>}>
        <Card><CardBody>
          {apiCoach ? (
            <>
              <div style={{ fontFamily: "var(--head)", fontSize: 24, fontWeight: 900 }}>{fullName(apiCoach)}</div>
              <div style={{ marginTop: 8, display: "flex", gap: 6 }}>
                <Badge variant="gold">Head Coach</Badge>
                {apiCoach.licenseType && <Badge variant="green">{apiCoach.licenseType}</Badge>}
              </div>
              <div style={{ marginTop: 12 }}>
                <DashInfoRow label="Team">{apiTeam?.name || "—"}</DashInfoRow>
                <DashInfoRow label="Nationality">{apiCoach.nationality || "—"}</DashInfoRow>
                <DashInfoRow label="Languages">{apiCoach.languages?.join(", ") || "—"}</DashInfoRow>
                <DashInfoRow label="Assistant">{apiCoach.assistantName || "—"}</DashInfoRow>
              </div>
            </>
          ) : (
            <div className="dash-empty">
              {myCoach.isLoading ? t("status.loading", "Loading…") : t("dash.coach.noProfile", "No coach profile is linked to your account yet. Ask the platform admin to link it.")}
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
        ) : (
          <Card><CardBody><div className="dash-empty">{t("dash.coach.noSquad", "Link a coach profile to see your squad.")}</div></CardBody></Card>
        )}
      </DashSection>

      <DashSection id="billing" title={t("sections.billing")} icon="credit-card"
        actions={<DashAction permission="billing:manage" variant="o">{t("actions.managePlan")}</DashAction>}>
        <Card><CardBody>
          <div className="dash-empty">{t("dash.noBillingData", "No billing information available from the backend yet.")}</div>
        </CardBody></Card>
      </DashSection>
    </>
  );
};

export default CoachDashboard;
