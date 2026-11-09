import { useSelector } from "react-redux";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import DashboardTopbar from "../../dashboard/components/DashboardTopbar";
import DashSection from "../../dashboard/components/DashSection";
import DashStats from "../../dashboard/components/DashStats";
import { Card, CardBody } from "../../../components/atoms/Card";
import { ADMIN_NAV, firstChildPath } from "../config/adminNav";
import {
  selectCountries, selectLeagues, selectClubs, selectPlayers,
} from "../../../app/slices/dataSlice";

/**
 * Hidden platform control panel — index (overview). Reachable only at
 * /internal/control by a signed-in platform_admin. Shows headline stats and a
 * grid of quick links to each admin domain (geography, competitions, …), which
 * now live on their own sub-routes instead of one long scrolling page.
 */
const AdminDashboard = () => {
  const { t } = useTranslation();
  const countries = useSelector(selectCountries);
  const leagues = useSelector(selectLeagues);
  const clubs = useSelector(selectClubs);
  const players = useSelector(selectPlayers);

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

      <DashSection id="domains" title={t("sections.control", "Control")} icon="🧭">
        <div className="grid-3">
          {ADMIN_NAV.map((item) => (
            <Link key={item.id} to={firstChildPath(item)} style={{ textDecoration: "none" }}>
              <Card className="admin-domain-card">
                <CardBody>
                  <div style={{ fontSize: 22, marginBottom: 6 }}>{item.icon}</div>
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
