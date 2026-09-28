import { useSelector, useDispatch } from "react-redux";
import { useTranslation } from "react-i18next";
import DashboardTopbar from "../../dashboard/components/DashboardTopbar";
import DashSection from "../../dashboard/components/DashSection";
import DashStats from "../../dashboard/components/DashStats";
import DashAction from "../../dashboard/components/DashAction";
import DashInfoRow from "../../dashboard/components/DashInfoRow";
import EntityForm from "../../dashboard/components/EntityForm";
import EntityTable from "../../dashboard/components/EntityTable";
import AdminUserRow from "../components/AdminUserRow";
import ContinentsAdmin from "../../countries/components/ContinentsAdmin";
import CountriesAdmin from "../../countries/components/CountriesAdmin";
import CitiesAdmin from "../../locations/components/CitiesAdmin";
import StadiumsAdmin from "../../locations/components/StadiumsAdmin";
import ConfederationsAdmin from "../../governance/components/ConfederationsAdmin";
import AssociationsAdmin from "../../governance/components/AssociationsAdmin";
import FederationsAdmin from "../../governance/components/FederationsAdmin";
import SeasonsAdmin from "../../competitions/components/SeasonsAdmin";
import CompetitionsAdmin from "../../competitions/components/CompetitionsAdmin";
import StagesAdmin from "../../competitions/components/StagesAdmin";
import ScheduleGeneratorAdmin from "../../competitions/components/ScheduleGeneratorAdmin";
import FixturesAdmin from "../../matches/components/FixturesAdmin";
import MatchesAdmin from "../../matches/components/MatchesAdmin";
import MatchEventsAdmin from "../../matches/components/MatchEventsAdmin";
import MatchStatsAdmin from "../../matches/components/MatchStatsAdmin";
import RefereeCrewAdmin from "../../officials/components/RefereeCrewAdmin";
import RefereeEvaluationsAdmin from "../../officials/components/RefereeEvaluationsAdmin";
import SubscriptionsAdmin from "../../plans/components/SubscriptionsAdmin";
import RoleAssignment from "../components/RoleAssignment";
import RolesCatalog from "../components/RolesCatalog";
import { Link } from "react-router-dom";
import RecalcStats from "../../stats/components/RecalcStats";
import TeamsAdmin from "../../teams/components/TeamsAdmin";
import FeaturedTeamsAdmin from "../../teams/components/FeaturedTeamsAdmin";
import PlayersAdmin from "../../players/components/PlayersAdmin";
import CoachesAdmin from "../../coaching/components/CoachesAdmin";
import CoachTacticalAttributesAdmin from "../../coaching/components/CoachTacticalAttributesAdmin";
import CoachHistoriesAdmin from "../../coaching/components/CoachHistoriesAdmin";
import CoachAttributeScoresAdmin from "../../coaching/components/CoachAttributeScoresAdmin";
import RefereesAdmin from "../../officials/components/RefereesAdmin";
import MediaManager from "../../media/components/MediaManager";
import ModerationQueue from "../../media/components/ModerationQueue";
import PlansAdmin from "../../plans/components/PlansAdmin";
import CallUpsAdmin from "../../squads/components/CallUpsAdmin";
import AgentsAdmin from "../../agents/components/AgentsAdmin";
import NewsAdmin from "../../news/components/NewsAdmin";
import { Card, CardBody } from "../../../components/atoms/Card";
import Badge from "../../../components/atoms/Badge";
import { MOCK_USERS } from "../../auth/config/mockUsers";
import {
  selectCountries, selectLeagues, selectClubs, selectPlayers,
  addLeague, removeLeague, addClub, removeClub,
} from "../../../app/slices/dataSlice";

const GEO = "platform:configure";

/**
 * Hidden platform control panel. Reachable only at /internal/control by a
 * signed-in platform_admin. Holds the wildcard permission, so every action is
 * available. Admin owns the data hierarchy: countries → leagues → clubs.
 */
const AdminDashboard = () => {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const countries = useSelector(selectCountries);
  const leagues = useSelector(selectLeagues);
  const clubs = useSelector(selectClubs);
  const players = useSelector(selectPlayers);
  const nameOfCountry = (id) => countries.find((c) => c.id === id)?.name || "—";
  const nameOfLeague = (id) => leagues.find((l) => l.id === id)?.name || "—";

  return (
    <>
      <DashboardTopbar title={t("dash.titles.platform_admin")} subtitle={t("dash.restrictedArea")} />

      <DashSection id="overview" title={t("sections.control")} icon="🛡">
        <DashStats items={[
          { value: countries.length, label: t("sections.countries") },
          { value: leagues.length, label: t("sections.leagues"), variant: "blue" },
          { value: clubs.length, label: t("sections.clubs"), variant: "gold" },
          { value: players.length, label: "Players", variant: "white" },
        ]} />
      </DashSection>

      {/* Geography & governance — cableados a la API real. */}
      <ContinentsAdmin />
      <CountriesAdmin />
      <CitiesAdmin />
      <StadiumsAdmin />
      <ConfederationsAdmin />
      <AssociationsAdmin />
      <FederationsAdmin />

      {/* Competiciones (temporadas → competiciones → fases) — cableadas a la API real. */}
      <SeasonsAdmin />
      <CompetitionsAdmin />
      <StagesAdmin />
      <ScheduleGeneratorAdmin />

      {/* Calendario, partidos y estadísticas de partido — cableados a la API real. */}
      <FixturesAdmin />
      <MatchesAdmin />
      <MatchEventsAdmin />
      <MatchStatsAdmin />

      {/* Ingesta de datos y OCR — módulo completo en /internal/control/ingest */}
      <DashSection id="ingest" title={t("sections.ingest")} icon="📥">
        <Link to="/internal/control/ingest" className="dash-btn dash-btn-g">
          Open Document Ingestion (OCR)
        </Link>
      </DashSection>

      {/* Recálculo de estadísticas bajo demanda (mock). */}
      <RecalcStats />

      {/* Entidades de fútbol (equipos, jugadores, entrenadores, árbitros) — cableadas a la API real. */}
      <TeamsAdmin />
      <PlayersAdmin />
      <CoachesAdmin />
      <CoachTacticalAttributesAdmin />
      <CoachHistoriesAdmin />
      <CoachAttributeScoresAdmin />
      <RefereesAdmin />
      <RefereeCrewAdmin />
      <RefereeEvaluationsAdmin />
      <FeaturedTeamsAdmin />

      {/* Multimedia (mock). */}
      <MediaManager />
      <ModerationQueue />

      {/* Directorios y contenido editorial (mock). */}
      <AgentsAdmin />
      <CallUpsAdmin />
      <NewsAdmin />
      <PlansAdmin />
      <SubscriptionsAdmin />

      <DashSection id="leagues" title={t("sections.leagues")} icon="📋">
        <Card><CardBody>
          <EntityForm
            submitLabel={t("actions.addLeague")}
            onSubmit={(v) => dispatch(addLeague(v))}
            fields={[
              { name: "name", label: "League", required: true, placeholder: "e.g. Botola Pro" },
              { name: "countryId", label: "Country", type: "select", required: true, options: countries.map((c) => ({ value: c.id, label: c.name })) },
              { name: "division", label: "Division", type: "number", placeholder: "1" },
            ]}
          />
        </CardBody></Card>
        <Card style={{ overflowX: "auto" }}>
          <EntityTable
            rows={leagues}
            onDelete={(r) => dispatch(removeLeague(r.id))}
            deletePermission={GEO}
            empty="No leagues yet."
            columns={[
              { key: "name", label: "League" },
              { key: "country", label: "Country", render: (r) => nameOfCountry(r.countryId) },
              { key: "division", label: "Div.", align: "center" },
            ]}
          />
        </Card>
      </DashSection>

      <DashSection id="clubs" title={t("sections.clubs")} icon="🏟">
        <Card><CardBody>
          <EntityForm
            submitLabel={t("actions.addClub")}
            onSubmit={(v) => dispatch(addClub(v))}
            fields={[
              { name: "name", label: "Club", required: true, placeholder: "e.g. Wydad AC" },
              { name: "leagueId", label: "League", type: "select", required: true, options: leagues.map((l) => ({ value: l.id, label: l.name })) },
              { name: "crest", label: "Crest (emoji)", placeholder: "🛡" },
              { name: "ownerEmail", label: "Club account (email)", type: "email", placeholder: "optional" },
              { name: "coachEmail", label: "Coach account (email)", type: "email", placeholder: "optional" },
            ]}
          />
        </CardBody></Card>
        <Card style={{ overflowX: "auto" }}>
          <EntityTable
            rows={clubs}
            onDelete={(r) => dispatch(removeClub(r.id))}
            deletePermission={GEO}
            empty="No clubs yet."
            columns={[
              { key: "name", label: "Club", render: (r) => <span>{r.crest} {r.name}</span> },
              { key: "league", label: "League", render: (r) => nameOfLeague(r.leagueId) },
              { key: "ownerEmail", label: "Owner", render: (r) => <span className="mn">{r.ownerEmail || "—"}</span> },
            ]}
          />
        </Card>
      </DashSection>

      <DashSection id="users" title={t("sections.users")} icon="👥"
        actions={<DashAction permission="users:manage">{t("actions.createUser")}</DashAction>}>
        <Card style={{ overflowX: "auto" }}>
          <table style={{ minWidth: 640 }}>
            <thead>
              <tr><th>Account</th><th>Email</th><th>Role</th><th className="c">Status</th><th className="r">Actions</th></tr>
            </thead>
            <tbody>
              {MOCK_USERS.map((u) => <AdminUserRow key={u.id} user={u} />)}
            </tbody>
          </table>
        </Card>
        <RoleAssignment />
      </DashSection>

      <DashSection id="roles" title={t("sections.rolesAccess")} icon="🔑"
        actions={<DashAction permission="roles:assign" variant="o">{t("actions.editPermissions")}</DashAction>}>
        <RolesCatalog />
      </DashSection>

      <DashSection id="content" title={t("sections.content")} icon="🧹"
        actions={<DashAction permission="content:moderate">{t("actions.reviewQueue")}</DashAction>}>
        <Card><CardBody>
          <DashInfoRow label="Flagged profiles"><Badge variant="gold">2</Badge></DashInfoRow>
          <DashInfoRow label="Reported media"><Badge variant="red">1</Badge></DashInfoRow>
        </CardBody></Card>
      </DashSection>

      <DashSection id="config" title={t("sections.config")} icon="⚙️"
        actions={<DashAction permission="platform:configure" variant="o">{t("actions.openSettings")}</DashAction>}>
        <Card><CardBody>
          <DashInfoRow label="Registrations"><Badge variant="green">Open</Badge></DashInfoRow>
          <DashInfoRow label="Maintenance mode"><Badge variant="dim">Off</Badge></DashInfoRow>
        </CardBody></Card>
      </DashSection>

      <DashSection id="audit" title={t("sections.audit")} icon="📜"
        actions={<DashAction permission="audit:view" variant="o">{t("actions.export")}</DashAction>}>
        <Card><CardBody style={{ fontFamily: "var(--mono)", fontSize: 11, color: "var(--text2)" }}>
          <div>[14:02] coach@fas.africa updated squad</div>
          <div>[13:47] club@fas.africa created transfer</div>
          <div>[13:10] admin@fas.africa suspended user u-temp</div>
        </CardBody></Card>
      </DashSection>
    </>
  );
};

export default AdminDashboard;
