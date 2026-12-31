import { Routes, Route, Outlet, Navigate } from "react-router-dom";
import Layout from "../components/organisms/Layout";

import HomePage from "../features/home/pages/HomePage";
import CountryPage from "../features/country/pages/CountryPage";
import CountryClubPage from "../features/country/pages/CountryClubPage";
import CountryLeaguePage from "../features/country/pages/CountryLeaguePage";
import CountryLeagueSectionPage from "../features/country/pages/CountryLeagueSectionPage";
import CountryClubResultsPage from "../features/country/pages/CountryClubResultsPage";
import CountryMatchPage from "../features/country/pages/CountryMatchPage";
import LeaguePlayerPage from "../features/player/pages/LeaguePlayerPage";
import LeaguesDirectoryPage from "../features/league/pages/LeaguesDirectoryPage";
import CoachesDirectoryPage from "../features/coaching/pages/CoachesDirectoryPage";
import ClubCoachPage from "../features/coaching/pages/ClubCoachPage";
import NationalTeamsPage from "../features/nationalTeams/pages/NationalTeamsPage";
import NationalPlayersPage from "../features/nationalTeams/pages/NationalPlayersPage";
import NationalCoachesPage from "../features/nationalTeams/pages/NationalCoachesPage";
import NationalTeamPage from "../features/nationalTeams/pages/NationalTeamPage";
import NationalPlayerPage from "../features/nationalTeams/pages/NationalPlayerPage";
import LeaguePage from "../features/league/pages/LeaguePage";
import ClubPage from "../features/club/pages/ClubPage";
import PlayerPage from "../features/player/pages/PlayerPage";
import PlayersListPage from "../features/player/pages/PlayersListPage";
import CoachPage from "../features/coach/pages/CoachPage";
import AcademiesPage from "../features/academies/pages/AcademiesPage";
import AcademyDetailPage from "../features/academies/pages/AcademyDetailPage";

import InternationalCompetitionsPage from "../features/competitions/pages/InternationalCompetitionsPage";
import AfconPage from "../features/competitions/pages/AfconPage";
import CafChampionsLeaguePage from "../features/competitions/pages/CafChampionsLeaguePage";
import CafConfederationPage from "../features/competitions/pages/CafConfederationPage";
import ChanPage from "../features/competitions/pages/ChanPage";
import WorldCupQualifiersPage from "../features/competitions/pages/WorldCupQualifiersPage";
import InternationalCompetitionPage from "../features/competitions/pages/InternationalCompetitionPage";

import MembershipPage from "../features/membership/pages/MembershipPage";
import CheckoutPage from "../features/checkout/pages/CheckoutPage";
import CheckoutSuccessPage from "../features/checkout/pages/CheckoutSuccessPage";
import CheckoutFailedPage from "../features/checkout/pages/CheckoutFailedPage";
import SupportPage from "../features/support/pages/SupportPage";
import FaqPage from "../features/faq/pages/FaqPage";
import TermsPage from "../features/terms/pages/TermsPage";

import AbroadPage from "../features/abroad/pages/AbroadPage";
import TransfersPage from "../features/transfers/pages/TransfersPage";
import MarketValuePage from "../features/marketValue/pages/MarketValuePage";
import NewsPage from "../features/news/pages/NewsPage";
import NewsArticlePage from "../features/news/pages/NewsArticlePage";
import NationalSquadPage from "../features/nationalSquad/pages/NationalSquadPage";
import FasTvPage from "../features/fastv/pages/FasTvPage";
import FascastPage from "../features/fascast/pages/FascastPage";
import MatchesPage from "../features/matches/pages/MatchesPage";
import MatchDetailPage from "../features/matches/pages/MatchDetailPage";
import ApiEntityRoute from "../features/apiData/components/ApiEntityRoute";
import MatchEventDetailPage from "../features/matches/pages/MatchEventDetailPage";
import CoachHistoryDetailPage from "../features/coaching/pages/CoachHistoryDetailPage";
import AttributeScoreDetailPage from "../features/coaching/pages/AttributeScoreDetailPage";
import TacticalAttributeDetailPage from "../features/coaching/pages/TacticalAttributeDetailPage";
import RefereesDirectoryPage from "../features/directories/pages/RefereesDirectoryPage";
import RefereeDetailPage from "../features/directories/pages/RefereeDetailPage";
import FifaRefereePage from "../features/directories/pages/FifaRefereePage";
import AgentsDirectoryPage from "../features/directories/pages/AgentsDirectoryPage";
import AgentPage from "../features/directories/pages/AgentPage";
import WomenFootballPage from "../features/women/pages/WomenFootballPage";
import ComparePage from "../features/compare/pages/ComparePage";
import StatsHubPage from "../features/stats/pages/StatsHubPage";
import SearchPage from "../features/search/pages/SearchPage";
import NotFoundPage from "../features/errors/pages/NotFoundPage";

import AccountPage from "../features/account/pages/AccountPage";
import MessagesPage from "../features/messaging/pages/MessagesPage";
import OffersPage from "../features/offers/pages/OffersPage";
import FavoritesPage from "../features/favorites/pages/FavoritesPage";
import NotificationsPage from "../features/realtime/pages/NotificationsPage";

import { ROLES, PERMISSIONS, roleHasPermission } from "../features/auth/config/roles";
import { useAuth } from "../features/auth/hooks/useAuth";
import ProtectedRoute from "../features/auth/components/ProtectedRoute";
import RequireRole from "../features/auth/components/RequireRole";
import InternalAccessGate from "../features/auth/components/InternalAccessGate";
import LoginPage from "../features/auth/pages/LoginPage";
import RegisterPage from "../features/auth/pages/RegisterPage";
import ForgotPasswordPage from "../features/auth/pages/ForgotPasswordPage";

import DashboardLayout from "../features/dashboard/components/DashboardLayout";
import DashboardIndex from "../features/dashboard/pages/DashboardIndex";
import PlayerDashboard from "../features/dashboard/pages/PlayerDashboard";
import CoachDashboard from "../features/dashboard/pages/CoachDashboard";
import RefereeDashboard from "../features/dashboard/pages/RefereeDashboard";
import ClubDashboard from "../features/dashboard/pages/ClubDashboard";
import AcademyDashboard from "../features/dashboard/pages/AcademyDashboard";
import AgentDashboard from "../features/dashboard/pages/AgentDashboard";

import AdminDashboard from "../features/admin/pages/AdminDashboard";
import AdminSectionPage from "../features/admin/pages/AdminSectionPage";
import { ADMIN_NAV, firstAllowedChildPath } from "../features/admin/config/adminNav";
import IngestPage from "../features/ingest/pages/IngestPage";

const Shell = () => (
  <Layout>
    <Outlet />
  </Layout>
);

/**
 * Redirige al primer CRUD que el rol puede abrir. Si el grupo existe pero el rol
 * no tiene ninguna sección permitida, lo saca del panel (evita un bucle de
 * redirects hacia una sección que AdminSectionPage volvería a bloquear).
 */
const GroupRedirect = ({ group }) => {
  const { role } = useAuth();
  const target = firstAllowedChildPath(group, role);
  return <Navigate to={target ?? "/"} replace />;
};

/** Barrera de ruta para páginas internas sin sección propia (p. ej. Ingest). */
const PermissionRoute = ({ permission, children }) => {
  const { role } = useAuth();
  if (!roleHasPermission(role, permission)) return <Navigate to="/" replace />;
  return children;
};

/** Árbol de rutas de la aplicación. Se mantiene fuera de App.jsx para que App
 *  quede como punto de composición mínimo. */
const AppRoutes = () => (
  <Routes>
    <Route element={<Shell />}>
      <Route path="/" element={<HomePage />} />
      <Route path="/country" element={<CountryPage />} />
      <Route path="/country/:slug" element={<CountryPage />} />
      <Route path="/country/:slug/league/:league" element={<CountryLeaguePage />} />
      <Route path="/country/:slug/league/:league/:section" element={<CountryLeagueSectionPage />} />
      <Route path="/country/:slug/club/:club/results" element={<CountryClubResultsPage />} />
      <Route path="/country/:slug/club/:club/match/:matchId" element={<CountryMatchPage />} />
      <Route path="/country/:slug/club/:club/player/:player" element={<LeaguePlayerPage />} />
      <Route path="/country/:slug/club/:club" element={<CountryClubPage />} />
      <Route path="/leagues" element={<LeaguesDirectoryPage />} />
      <Route path="/league" element={<Navigate to="/leagues" replace />} />
      {/* Rutas antiguas de la API: redirigen a /country/… (mismo diseño) si la entidad está en una liga de la API. */}
      <Route path="/league/:competitionId" element={<ApiEntityRoute kind="competition" param="competitionId" fallback={<LeaguePage />} />} />
      <Route path="/club" element={<ApiEntityRoute kind="team" query="team" fallback={<ClubPage />} />} />
      <Route path="/player" element={<PlayersListPage />} />
      <Route path="/player/:id" element={<ApiEntityRoute kind="player" param="id" fallback={<PlayerPage />} />} />
      <Route path="/coaches" element={<CoachesDirectoryPage />} />
      <Route path="/coaches/:iso/:club" element={<ClubCoachPage />} />
      <Route path="/coach" element={<ApiEntityRoute kind="coach" query="coach" noIdTo="/coaches" fallback={<CoachPage />} />} />
      <Route path="/coach-history/:id" element={<CoachHistoryDetailPage />} />
      <Route path="/coach-scores/:id" element={<AttributeScoreDetailPage />} />
      <Route path="/tactical-attributes/:id" element={<TacticalAttributeDetailPage />} />
      <Route path="/academies" element={<AcademiesPage />} />
      <Route path="/academies/:id" element={<AcademyDetailPage />} />

      <Route path="/international" element={<InternationalCompetitionsPage />} />
      <Route path="/international/afcon" element={<AfconPage />} />
      <Route path="/international/caf-cl" element={<CafChampionsLeaguePage />} />
      <Route path="/international/caf-conf" element={<CafConfederationPage />} />
      <Route path="/international/chan" element={<ChanPage />} />
      <Route path="/international/wc-qualifiers" element={<WorldCupQualifiersPage />} />
      <Route path="/international/:code" element={<InternationalCompetitionPage />} />
      <Route path="/club-international" element={<Navigate to="/international?kind=club" replace />} />

      <Route path="/membership" element={<MembershipPage />} />
      <Route path="/checkout" element={<CheckoutPage />} />
      <Route path="/checkout/success" element={<CheckoutSuccessPage />} />
      <Route path="/checkout/failed" element={<CheckoutFailedPage />} />
      <Route path="/support" element={<SupportPage />} />
      <Route path="/faq" element={<FaqPage />} />
      <Route path="/terms" element={<TermsPage />} />

      <Route path="/abroad" element={<AbroadPage />} />
      <Route path="/abroad/:region" element={<AbroadPage />} />
      <Route path="/transfers" element={<TransfersPage />} />
      <Route path="/market-value" element={<MarketValuePage />} />
      <Route path="/news" element={<NewsPage />} />
      <Route path="/news/:id" element={<NewsArticlePage />} />
      <Route path="/national-teams" element={<NationalTeamsPage />} />
      <Route path="/favorites" element={<FavoritesPage />} />
      <Route path="/international-players" element={<NationalPlayersPage />} />
      <Route path="/national-coaches" element={<NationalCoachesPage />} />
      <Route path="/national-teams/:iso" element={<NationalTeamPage />} />
      <Route path="/national-teams/:iso/player/:slug" element={<NationalPlayerPage />} />
      <Route path="/national-squad" element={<Navigate to="/national-teams" replace />} />
      <Route path="/national-squad/:teamId" element={<ApiEntityRoute kind="team" param="teamId" fallback={<NationalSquadPage />} />} />
      <Route path="/fas-tv" element={<FasTvPage />} />
      <Route path="/fascast" element={<FascastPage />} />

      {/* Match center + directorios públicos + herramientas */}
      <Route path="/matches" element={<MatchesPage />} />
      <Route path="/match/:id" element={<ApiEntityRoute kind="match" param="id" fallback={<MatchDetailPage />} />} />
      <Route path="/match-event/:id" element={<MatchEventDetailPage />} />
      <Route path="/referees" element={<RefereesDirectoryPage />} />
      <Route path="/referees/:id" element={<RefereeDetailPage />} />
      <Route path="/referees/fifa/:iso/:slug" element={<FifaRefereePage />} />
      <Route path="/agents" element={<AgentsDirectoryPage />} />
      <Route path="/agents/:iso/:id" element={<AgentPage />} />
      <Route path="/women" element={<WomenFootballPage />} />
      <Route path="/compare" element={<ComparePage />} />
      <Route path="/stats" element={<StatsHubPage />} />
      <Route path="/search" element={<SearchPage />} />

      {/* Comodín — cualquier URL desconocida */}
      <Route path="*" element={<NotFoundPage />} />
    </Route>

    {/* Auth */}
    <Route path="/login" element={<LoginPage />} />
    <Route path="/register" element={<RegisterPage />} />
    <Route path="/forgot-password" element={<ForgotPasswordPage />} />

    {/* Role dashboards — authenticated, each panel locked to its role */}
    <Route
      path="/dashboard"
      element={
        <ProtectedRoute>
          <DashboardLayout />
        </ProtectedRoute>
      }
    >
      <Route index element={<DashboardIndex />} />
      {/* Vistas transversales para cualquier usuario autenticado */}
      <Route path="account" element={<AccountPage />} />
      <Route path="messages" element={<MessagesPage />} />
      <Route path="offers" element={<OffersPage />} />
      <Route path="favorites" element={<Navigate to="/favorites" replace />} />
      <Route path="notifications" element={<NotificationsPage />} />
      <Route path="player" element={<RequireRole roles={ROLES.PLAYER}><PlayerDashboard /></RequireRole>} />
      <Route path="coach" element={<RequireRole roles={ROLES.COACH}><CoachDashboard /></RequireRole>} />
      <Route path="referee" element={<RequireRole roles={ROLES.REFEREE}><RefereeDashboard /></RequireRole>} />
      <Route path="club" element={<RequireRole roles={ROLES.CLUB}><ClubDashboard /></RequireRole>} />
      <Route path="academy" element={<RequireRole roles={ROLES.ACADEMY}><AcademyDashboard /></RequireRole>} />
      <Route path="agent" element={<RequireRole roles={ROLES.AGENT}><AgentDashboard /></RequireRole>} />
    </Route>

    {/* Hidden internal control panel. Not linked anywhere; roles outside
        INTERNAL_ROLES are silently redirected to "/" so the route stays
        undiscoverable. Las secciones se protegen además por permiso. */}
    <Route
      path="/internal/control"
      element={
        <InternalAccessGate>
          <DashboardLayout />
        </InternalAccessGate>
      }
    >
      <Route index element={<AdminDashboard />} />
      <Route
        path="ingest"
        element={
          <PermissionRoute permission={PERMISSIONS.CONTENT_MODERATE}>
            <IngestPage />
          </PermissionRoute>
        }
      />
      <Route
        path="users/audit-logs"
        element={<Navigate to="/internal/control/audit/logs" replace />}
      />
      <Route
        path="users/account-links"
        element={<Navigate to="/internal/control/users/users" replace />}
      />
      {/* Rutas legacy: Agents y National Squads salieron de Content Moderation. */}
      <Route
        path="content/agents"
        element={<Navigate to="/internal/control/football/agents" replace />}
      />
      <Route
        path="content/call-ups"
        element={<Navigate to="/internal/control/football/call-ups" replace />}
      />

      {/* Cada grupo con hijos redirige a su primer CRUD accesible por rol. */}
      {ADMIN_NAV.filter((g) => g.children?.length).map((g) => (
        <Route key={g.id} path={g.slug} element={<GroupRedirect group={g} />} />
      ))}
      {/* Cada sección es su propia ruta y renderiza un único CRUD. */}
      <Route path=":group/:section" element={<AdminSectionPage />} />
    </Route>
  </Routes>
);

export default AppRoutes;
