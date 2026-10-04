import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import PageHero from "../../../components/molecules/PageHero";
import { Card, CardHead } from "../../../components/atoms/Card";
import Badge from "../../../components/atoms/Badge";
import { useTeams } from "../../teams/hooks/useTeams";
import { isWomenGender } from "../../../lib/entityFormat";

/** Fútbol femenino (FAS-003 lo lista como categoría). Contenido público mock. */
const LEAGUES = [
  { name: "Nigeria NWFL Premiership", teams: 14, champion: "Bayelsa Queens" },
  { name: "South Africa Hollywoodbets Super League", teams: 16, champion: "Mamelodi Sundowns Ladies" },
  { name: "Morocco D1 Féminine", teams: 12, champion: "AS FAR" },
];
const SCORERS = [
  { r: 1, name: "Asisat Oshoala", team: "Bay Area · NGA", g: 19 },
  { r: 2, name: "Barbra Banda", team: "Orlando · ZAM", g: 17 },
  { r: 3, name: "Ghizlane Chebbak", team: "AS FAR · MAR", g: 15 },
];

const WomenFootballPage = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const apiTeams = useTeams({ page: 1, limit: 300 });
  const womenTeams = (apiTeams.data?.items ?? []).filter((tm) => isWomenGender(tm.teamGender));
  const usingApi = womenTeams.length > 0;

  return (
    <div>
      <PageHero
        style={{ background: "var(--bg2)" }}
        eyebrow={t("women.eyebrow", "Women's Football")}
        title="⚽ Women's Football"
        subtitle={t("women.sub", "Leagues, clubs and players across African women's football.")}
        badges={<Badge variant="gold">WAFCON</Badge>}
      />
      <div className="wrap">
        <div style={{ display: "grid", gridTemplateColumns: "1fr 320px", gap: 16 }} className="grid-2">
          <Card>
            {usingApi ? (
              <>
                <CardHead title={t("women.teams", "Women's teams")} right={<Badge variant="green">{womenTeams.length}</Badge>} />
                <table>
                  <thead><tr><th>Team</th><th className="c">National</th></tr></thead>
                  <tbody>
                    {womenTeams.map((tm) => (
                      <tr key={tm.id} style={{ cursor: "pointer" }} onClick={() => navigate(tm.isNationalTeam ? `/national-squad/${tm.id}` : `/club?team=${tm.id}`)}><td style={{ fontWeight: 700 }}>{tm.name}</td><td className="c">{tm.isNationalTeam ? "✓" : "—"}</td></tr>
                    ))}
                  </tbody>
                </table>
              </>
            ) : (
              <>
                <CardHead title={t("women.leagues", "Top leagues")} />
                <table>
                  <thead><tr><th>League</th><th className="c">Teams</th><th>Champion</th></tr></thead>
                  <tbody>
                    {LEAGUES.map((l) => (
                      <tr key={l.name}><td style={{ fontWeight: 700 }}>{l.name}</td><td className="c"><span className="mn">{l.teams}</span></td><td>{l.champion}</td></tr>
                    ))}
                  </tbody>
                </table>
              </>
            )}
          </Card>
          <Card>
            <CardHead title={t("women.scorers", "Top scorers")} />
            <div style={{ padding: "4px 14px" }}>
              {SCORERS.map((s) => (
                <div className="scorer-row" key={s.r}>
                  <div className={`sc-rank ${s.r === 1 ? "gold" : ""}`}>{s.r}</div>
                  <div className="sc-info"><div className="sc-name">{s.name}</div><div className="sc-team">{s.team}</div></div>
                  <div><div className="sc-goals">{s.g}</div><div className="sc-sub">goals</div></div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default WomenFootballPage;
