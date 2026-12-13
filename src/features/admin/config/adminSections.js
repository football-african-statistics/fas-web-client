import ContinentsAdmin from "../../countries/components/ContinentsAdmin";
import CountriesAdmin from "../../countries/components/CountriesAdmin";
import FeaturedCountriesAdmin from "../../countries/components/FeaturedCountriesAdmin";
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
import MatchLineupsAdmin from "../../matches/components/MatchLineupsAdmin";
import MatchStatsAdmin from "../../matches/components/MatchStatsAdmin";
import RecalcStats from "../../stats/components/RecalcStats";
import TeamsAdmin from "../../teams/components/TeamsAdmin";
import FeaturedTeamsAdmin from "../../teams/components/FeaturedTeamsAdmin";
import PlayersAdmin from "../../players/components/PlayersAdmin";
import CoachesAdmin from "../../coaching/components/CoachesAdmin";
import CoachTacticalAttributesAdmin from "../../coaching/components/CoachTacticalAttributesAdmin";
import CoachHistoriesAdmin from "../../coaching/components/CoachHistoriesAdmin";
import CoachAttributeScoresAdmin from "../../coaching/components/CoachAttributeScoresAdmin";
import RefereesAdmin from "../../officials/components/RefereesAdmin";
import RefereeCrewAdmin from "../../officials/components/RefereeCrewAdmin";
import RefereeEvaluationsAdmin from "../../officials/components/RefereeEvaluationsAdmin";
import MediaManager from "../../media/components/MediaManager";
import ModerationQueue from "../../media/components/ModerationQueue";
import AgentsAdmin from "../../agents/components/AgentsAdmin";
import NewsAdmin from "../../news/components/NewsAdmin";
import FascastAdmin from "../../fascast/components/FascastAdmin";
import CallUpsAdmin from "../../squads/components/CallUpsAdmin";
import PlansAdmin from "../../plans/components/PlansAdmin";
import SubscriptionsAdmin from "../../plans/components/SubscriptionsAdmin";
import UsersAdmin from "../components/UsersAdmin";
import RolesCatalog from "../components/RolesCatalog";
import AccountLinksAdmin from "../components/AccountLinksAdmin";
import EditorAccessAdmin from "../components/EditorAccessAdmin";
import AuditLogAdmin from "../components/AuditLogAdmin";

/**
 * Registro central: clave de sección → componente CRUD. Lo consume
 * AdminSectionPage para renderizar un único CRUD por ruta. Las claves coinciden
 * con `child.component` en adminNav.js.
 *
 * Algunas entradas componen más de un panel relacionado (p. ej. `users` =
 * tabla + asignación de rol; `plans` ya incluye categorías dentro de
 * PlansAdmin), de modo que cada ruta sigue siendo una unidad funcional.
 */
export const ADMIN_SECTIONS = {
  // Geografía
  continents: ContinentsAdmin,
  countries: CountriesAdmin,
  featuredCountries: FeaturedCountriesAdmin,
  cities: CitiesAdmin,
  stadiums: StadiumsAdmin,
  // Gobernanza
  confederations: ConfederationsAdmin,
  associations: AssociationsAdmin,
  federations: FederationsAdmin,
  // Competiciones
  seasons: SeasonsAdmin,
  competitions: CompetitionsAdmin,
  stages: StagesAdmin,
  scheduleGenerator: ScheduleGeneratorAdmin,
  // Partidos
  fixtures: FixturesAdmin,
  matches: MatchesAdmin,
  matchEvents: MatchEventsAdmin,
  matchLineups: MatchLineupsAdmin,
  matchStats: MatchStatsAdmin,
  recalc: RecalcStats,
  // Entidades de fútbol
  teams: TeamsAdmin,
  featuredTeams: FeaturedTeamsAdmin,
  players: PlayersAdmin,
  coaches: CoachesAdmin,
  tacticalAttributes: CoachTacticalAttributesAdmin,
  coachHistory: CoachHistoriesAdmin,
  coachScores: CoachAttributeScoresAdmin,
  referees: RefereesAdmin,
  refereeCrew: RefereeCrewAdmin,
  refereeEvaluations: RefereeEvaluationsAdmin,
  // Estructura: alias hacia los CRUD reales de la API. Se mantienen las
  // rutas legacy /structure/leagues y /structure/clubs para no romper enlaces.
  leagues: CompetitionsAdmin,
  clubs: TeamsAdmin,
  // Multimedia
  media: MediaManager,
  moderation: ModerationQueue,
  // Contenido
  agents: AgentsAdmin,
  newsAdmin: NewsAdmin,
  fascastAdmin: FascastAdmin,
  callUps: CallUpsAdmin,
  // Facturación
  plans: PlansAdmin,
  subscriptions: SubscriptionsAdmin,
  // Usuarios y roles
  users: UsersAdmin,
  accountLinks: AccountLinksAdmin,
  roles: RolesCatalog,
  // Acceso editorial y auditoría (FP-69)
  editorAccess: EditorAccessAdmin,
  auditLogs: AuditLogAdmin,
};

/** Resuelve el componente CRUD de una clave de sección, o null. */
export const sectionComponent = (key) => ADMIN_SECTIONS[key] || null;
