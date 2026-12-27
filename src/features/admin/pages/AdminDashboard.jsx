import { useSelector } from "react-redux";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import DashboardTopbar from "../../dashboard/components/DashboardTopbar";
import DashSection from "../../dashboard/components/DashSection";
import DashStats from "../../dashboard/components/DashStats";
import { Card, CardBody } from "../../../components/atoms/Card";
import Icon from "../../../components/atoms/Icon";
import { firstAllowedChildPath, navForRole } from "../config/adminNav";
import { useAuth } from "../../auth/hooks/useAuth";
import {
  selectCountries, selectLeagues, selectClubs, selectPlayers,
} from "../../../app/slices/dataSlice";
import { useCountries } from "../../countries/hooks/useCountries";
import { useCompetitions } from "../../competitions/hooks/useCompetitions";
import { useTeams } from "../../teams/hooks/useTeams";
import { usePlayers } from "../../players/hooks/usePlayers";

/**
 * Hidden platform control panel — index (overview). Reachable only at
 * /internal/control by a signed-in platform_admin. Shows headline stats and a
 * grid of quick links to each admin domain (geography, competitions, …), which
 * now live on their own sub-routes instead of one long scrolling page.
 */
const AdminDashboard = () => {
  const { t } = useTranslation();
  const { role } = useAuth();
  const visibleNav = navForRole(role);
  // Los datos de Redux son seeds de demo (2/2/2/2); el resumen debe leer los
  // totales reales de la API igual que la portada.
  const demoCountries = useSelector(selectCountries);
  const demoLeagues = useSelector(selectLeagues);
  const demoClubs = useSelector(selectClubs);
  const demoPlayers = useSelector(selectPlayers);

  const countries = useCountries({ page: 1, limit: 1 });
  const leagues = useCompetitions({ page: 1, limit: 1 });
  const clubs = useTeams({ page: 1, limit: 1, isNationalTeam: false });
  const players = usePlayers({ page: 1, limit: 1 });

  const totals = {
    countries: countries.data?.meta?.total ?? demoCountries.length,
    leagues: leagues.data?.meta?.total ?? demoLeagues.length,
    clubs: clubs.data?.meta?.total ?? demoClubs.length,
    players: players.data?.meta?.total ?? demoPlayers.length,
  };
  const fmt = (n) => Number(n ?? 0).toLocaleString("en-US");

  return (
    <>
      <DashboardTopbar title={t("dash.titles.platform_admin")} subtitle={t("dash.restrictedArea")} />

      <DashSection id="overview" title={t("sections.control")} icon="shield">
        <DashStats items={[
          { value: fmt(totals.countries), label: t("sections.countries") },
          { value: fmt(totals.leagues), label: t("sections.leagues"), variant: "blue" },
          { value: fmt(totals.clubs), label: t("sections.clubs"), variant: "gold" },
          { value: fmt(totals.players), label: "Players", variant: "white" },
        ]} />
      </DashSection>

      <DashSection id="domains" title={t("sections.control", "Control")} icon="compass">
        <div className="grid-3">
          {visibleNav.map((item) => (
            <Link
              key={item.id}
              to={firstAllowedChildPath(item, role) ?? "/internal/control"}
              style={{ textDecoration: "none" }}
            >
              <Card className="admin-domain-card">
                <CardBody>
                  <div style={{ marginBottom: 6, color: "var(--green)", display: "flex" }}>
                    {typeof item.icon === "string" ? <Icon name={item.icon} size={22} /> : item.icon}
                  </div>
                  <div className="card-title" style={{ marginBottom: 4 }}>
                    {t(item.labelKey, item.fallback)}
                  </div>
                  <div style={{ fontSize: "var(--fs-sm)", color: "var(--text2)" }}>
                    {item.children?.length
                      ? item.children.map((c) => t(c.labelKey, c.fallback)).join(" · ")
                      : t("sections.ingest")}
                  </div>
                </CardBody>
              </Card>
            </Link>
          ))}
        </div>
      </DashSection>
    </>
  );
};

export default AdminDashboard;
