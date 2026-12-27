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
import { selectPlayers, selectClubs, selectLeagues, selectCountries, addPlayer, removePlayer } from "../../../app/slices/dataSlice";
import { useMyTeams } from "../../teams/hooks/useTeams";
import { usePlayers } from "../../players/hooks/usePlayers";
import { useFederations } from "../../governance/hooks/useGovernance";
import { getIdToken } from "../../../lib/authToken";
import { fullName } from "../../../lib/entityFormat";

/**
 * Club panel: its own club + roster (players it registers), transfers.
 *
 * Con sesión de la API, el club es el equipo que el admin vinculó a la cuenta
 * (myTeams) y la plantilla son sus jugadores reales (solo lectura: el alta de
 * jugadores es de SUPER_ADMIN). Sin equipo vinculado se usa el club de
 * demostración por email (dataSlice). Fichajes, analítica y facturación siguen mock.
 */
const ClubDashboard = () => {
  const { t } = useTranslation();
  const { user } = useAuth();
  const dispatch = useDispatch();
  const allPlayers = useSelector(selectPlayers);
  const clubs = useSelector(selectClubs);
  const leagues = useSelector(selectLeagues);
  const countries = useSelector(selectCountries);

  const myTeams = useMyTeams({ enabled: Boolean(getIdToken()) });
  const apiTeam = myTeams.data?.[0] ?? null;
  const apiPlayers = usePlayers({ page: 1, limit: 1000 });
  const federations = useFederations({ page: 1, limit: 300 });
  const apiRoster = apiTeam ? (apiPlayers.data?.items ?? []).filter((p) => p.teamId === apiTeam.id) : [];
  const federation = apiTeam ? (federations.data?.items ?? []).find((f) => f.id === apiTeam.federationId) : null;

  const club = clubs.find((c) => c.ownerEmail === user?.email) || null;
  const league = club ? leagues.find((l) => l.id === club.leagueId) : null;
  const country = league ? countries.find((c) => c.id === league.countryId) : null;
  const players = club ? allPlayers.filter((p) => p.clubId === club.id) : [];

  return (
    <>
      <DashboardTopbar title={t("dash.titles.club")} subtitle={apiTeam?.name ?? (club ? club.name : user?.name)} />

      <DashSection id="overview" title={t("sections.overview")} icon="bar-chart-3">
        <DashStats items={apiTeam ? [
          { value: apiRoster.length, label: t("sections.roster") },
          { value: apiTeam.teamGender || "—", label: "Category", variant: "blue" },
          { value: federation?.name || "—", label: "Federation", variant: "gold" },
          { value: apiTeam.isNationalTeam ? "National" : "Club", label: "Type", variant: "white" },
        ] : [
          { value: players.length, label: t("sections.roster") },
          { value: league ? `Div ${league.division}` : "—", label: "Division", variant: "blue" },
          { value: country?.name || "—", label: t("sections.countries"), variant: "gold" },
          { value: "€48M", label: "Squad value", variant: "white" },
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
          ) : club ? (
            <>
              <div style={{ fontFamily: "var(--head)", fontSize: 24, fontWeight: 900 }}>{club.crest} {club.name}</div>
              <DashInfoRow label={t("sections.leagues")}>{league?.name || "—"}</DashInfoRow>
              <DashInfoRow label={t("sections.countries")}>{country?.name || "—"}</DashInfoRow>
            </>
          ) : (
            <div className="dash-empty">No club is linked to {user?.email}. Ask the platform admin to set this account as a club owner.</div>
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
        ) : (<>
        {club && (
          <Card><CardBody>
            <EntityForm
              submitLabel={t("actions.addPlayer")}
              onSubmit={(v) => dispatch(addPlayer({ ...v, clubId: club.id }))}
              fields={[
                { name: "name", label: "Player name", required: true },
                { name: "position", label: "Position", placeholder: "FW / MF / DF / GK" },
                { name: "number", label: "Shirt number", type: "number" },
                { name: "accountEmail", label: "Link to player account (email)", type: "email", placeholder: "optional — shows in their dashboard" },
              ]}
            />
          </CardBody></Card>
        )}
        <Card style={{ overflowX: "auto" }}>
          <EntityTable
            rows={players}
            onDelete={(r) => dispatch(removePlayer(r.id))}
            deletePermission="roster:manage"
            empty="No players registered yet — add one above."
            columns={[
              { key: "name", label: "Player" },
              { key: "position", label: "Pos", align: "center" },
              { key: "number", label: "#", align: "center" },
              { key: "accountEmail", label: "Account", render: (r) => <span className="mn">{r.accountEmail || "—"}</span> },
            ]}
          />
        </Card>
        </>)}
      </DashSection>

      <DashSection id="transfers" title={t("sections.transfers")} icon="repeat-2"
        actions={<DashAction permission="transfers:manage">{t("actions.newTransfer")}</DashAction>}>
        <Card><CardBody>
          <DashInfoRow label="Incoming · S. Diallo"><Badge variant="gold">Negotiating</Badge></DashInfoRow>
          <DashInfoRow label="Outgoing · M. Salah Jr"><Badge variant="green">Agreed</Badge></DashInfoRow>
        </CardBody></Card>
      </DashSection>

      <DashSection id="analytics" title={t("sections.analytics")} icon="trending-up"
        actions={<DashAction permission="analytics:view" variant="o">{t("actions.openReports")}</DashAction>}>
        <Card><CardBody style={{ color: "var(--text2)", fontSize: 12 }}>League position 1st · xG diff +14 · attendance 78%.</CardBody></Card>
      </DashSection>

      <DashSection id="billing" title={t("sections.billing")} icon="credit-card"
        actions={<DashAction permission="billing:manage" variant="o">{t("actions.managePlan")}</DashAction>}>
        <Card><CardBody>
          <DashInfoRow label="Plan">Clubs · €500/yr</DashInfoRow>
          <DashInfoRow label="Status"><Badge variant="green">Active</Badge></DashInfoRow>
        </CardBody></Card>
      </DashSection>
    </>
  );
};

export default ClubDashboard;
