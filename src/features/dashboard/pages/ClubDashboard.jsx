import { useTranslation } from "react-i18next";
import DashboardTopbar from "../components/DashboardTopbar";
import DashSection from "../components/DashSection";
import DashStats from "../components/DashStats";
import DashAction from "../components/DashAction";
import DashInfoRow from "../components/DashInfoRow";
import EntityTable from "../components/EntityTable";
import { Card, CardBody } from "../../../components/atoms/Card";
import { useAuth } from "../../auth/hooks/useAuth";
import { useMyTeams } from "../../teams/hooks/useTeams";
import { usePlayers } from "../../players/hooks/usePlayers";
import { useFederations } from "../../governance/hooks/useGovernance";
import { getIdToken } from "../../../lib/authToken";
import { fullName } from "../../../lib/entityFormat";

/**
 * Club panel: the club is the team the admin linked to this account (myTeams)
 * and the roster its real players. No demo fallback: without a linked team it
 * shows an empty state.
 */
const ClubDashboard = () => {
  const { t } = useTranslation();
  const { user } = useAuth();

  const myTeams = useMyTeams({ enabled: Boolean(getIdToken()) });
  const apiTeam = myTeams.data?.[0] ?? null;
  const apiPlayers = usePlayers({ page: 1, limit: 1000 });
  const federations = useFederations({ page: 1, limit: 300 });
  const apiRoster = apiTeam ? (apiPlayers.data?.items ?? []).filter((p) => p.teamId === apiTeam.id) : [];
  const federation = apiTeam ? (federations.data?.items ?? []).find((f) => f.id === apiTeam.federationId) : null;

  return (
    <>
      <DashboardTopbar title={t("dash.titles.club")} subtitle={apiTeam?.name ?? user?.name} />

      <DashSection id="overview" title={t("sections.overview")} icon="bar-chart-3">
        <DashStats items={apiTeam ? [
          { value: apiRoster.length, label: t("sections.roster") },
          { value: apiTeam.teamGender || "—", label: "Category", variant: "blue" },
          { value: federation?.name || "—", label: "Federation", variant: "gold" },
          { value: apiTeam.isNationalTeam ? "National" : "Club", label: "Type", variant: "white" },
        ] : [
          { value: "—", label: t("sections.roster") },
          { value: "—", label: "Category", variant: "blue" },
          { value: "—", label: "Federation", variant: "gold" },
          { value: "—", label: "Type", variant: "white" },
        ]} />
      </DashSection>

      <DashSection id="profile" title={t("sections.clubProfile")} icon="building-2"
        actions={<DashAction permission="profile:edit">{t("actions.editClub")}</DashAction>}>
        <Card><CardBody>
          {apiTeam ? (
            <>
              <div style={{ fontFamily: "var(--head)", fontSize: 24, fontWeight: 900 }}>{apiTeam.name}</div>
              <DashInfoRow label="Federation">{federation?.name || "—"}</DashInfoRow>
              <DashInfoRow label="Category">{apiTeam.teamGender || "—"}</DashInfoRow>
              <DashInfoRow label="FIFA ranking">{apiTeam.fifaRanking ?? "—"}</DashInfoRow>
            </>
          ) : (
            <div className="dash-empty">
              {myTeams.isLoading
                ? t("status.loading", "Loading…")
                : t("dash.club.noTeam", "No club is linked to {{email}}. Ask the platform admin to link your account.", { email: user?.email })}
            </div>
          )}
        </CardBody></Card>
      </DashSection>

      <DashSection id="roster" title={t("sections.roster")} icon="users">
        {apiTeam ? (
          <Card style={{ overflowX: "auto" }}>
            <EntityTable
              rows={apiRoster.map((p) => ({ ...p, name: fullName(p) }))}
              empty="No players registered with this team yet."
              columns={[
                { key: "name", label: "Player" },
                { key: "position", label: "Pos", align: "center" },
                { key: "shirtNumber", label: "#", align: "center" },
                { key: "nationality", label: "Nationality" },
              ]}
            />
          </Card>
        ) : (
          <Card><CardBody><div className="dash-empty">{t("dash.club.noRoster", "Link a club to see its roster.")}</div></CardBody></Card>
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

export default ClubDashboard;
