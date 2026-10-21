import { leagueLogoUrl } from "../../country/data/leagueLogos";
import EntityLogo from "../../../components/atoms/EntityLogo";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import PageHero from "../../../components/molecules/PageHero";
import { Card, CardHead, CardBody } from "../../../components/atoms/Card";
import Badge from "../../../components/atoms/Badge";
import { AFRICA_COUNTRY_LIST } from "../../map/data/africaCountries";
import { COUNTRY_LEAGUES, leagueLabel } from "../../country/data/countryLeagues";
import { useCompetitions } from "../../competitions/hooks/useCompetitions";
import { useCountryFilter } from "../../country/hooks/useCountryFilter";
import { standingsIndexOf } from "../../country/hooks/useCountryStandings";
import { CountryPicker, Flag } from "../../country/components/CountryBrowse";

const byName = [...AFRICA_COUNTRY_LIST].sort((a, b) => a.name.localeCompare(b.name));

/**
 * Ligas y clasificaciones por país (`/leagues`).
 * - Arriba, las competiciones nacionales de la API: son las que tienen
 *   clasificación real (`/league/:id`).
 * - Debajo, las ligas reales de los 54 países (data/countryLeagues.js): 1.ª y
 *   2.ª división, clubes y temporada, enlazadas a su vista de equipos. Mientras
 *   la API no tenga la competición, se enlaza la clasificación real de Wikipedia
 *   (data/standings.json) o figura como pendiente.
 * Filtro por país sincronizado con `?country=`.
 */
const LeaguesDirectoryPage = () => {
  const { t } = useTranslation();
  const [iso, setIso] = useCountryFilter();
  const apiComps = (useCompetitions({ page: 1, limit: 300, international: false }).data?.items ?? [])
    .filter((c) => c.competitionType !== "CUP");
  const apiByIso = apiComps.reduce((acc, c) => {
    const k = String(c.countryCode ?? "").toUpperCase();
    (acc[k] ??= []).push(c);
    return acc;
  }, {});
  const shownApi = iso ? apiByIso[iso] ?? [] : apiComps;
  const countries = iso ? byName.filter((c) => c.iso === iso) : byName;

  return (
    <div>
      <PageHero
        style={{ background: "var(--bg2)" }}
        eyebrow={t("browse.leaguesEyebrow", "Leagues & standings")}
        title={`📋 ${t("browse.leaguesTitle", "Leagues by country")}`}
        subtitle={t("browse.leaguesSub", "Every national league in the 54 African countries, with their clubs.")}
      />
      <div className="wrap">
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", marginBottom: 14 }}>
          <CountryPicker value={iso} onChange={setIso} />
        </div>

        <Card style={{ marginBottom: 14 }}>
          <CardHead
            title={`🏆 ${t("browse.withStandings", "Competitions with standings on FAS")}`}
            right={<Badge variant="green">{shownApi.length}</Badge>}
          />
          <CardBody>
            {shownApi.length === 0 ? (
              <div className="dash-empty">{t("browse.noApiLeagues", "No national competitions with standings yet for this selection: pending until the federation loads them.")}</div>
            ) : (
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                {shownApi.map((c) => (
                  <Link key={c.id} to={`/league/${c.id}`} className="dash-btn dash-btn-o" style={{ textDecoration: "none", display: "inline-flex", alignItems: "center", gap: 6 }}>
                    {c.countryCode && <Flag iso={String(c.countryCode).toUpperCase()} size={16} />}
                    {c.name}
                  </Link>
                ))}
              </div>
            )}
          </CardBody>
        </Card>

        <Card style={{ overflowX: "auto" }}>
          <CardHead
            title={`🌍 ${t("browse.nationalLeagues", "National leagues")}`}
          />
          <table>
            <thead>
              <tr>
                <th>{t("browse.country", "Country")}</th>
                <th>{t("browse.topFlight", "Top flight")}</th>
                <th className="c">{t("browse.clubs", "Clubs")}</th>
                <th>{t("browse.secondTier", "Second tier")}</th>
                <th className="r">{t("browse.standings", "Standings")}</th>
              </tr>
            </thead>
            <tbody>
              {countries.map((c) => {
                const leagues = COUNTRY_LEAGUES[c.iso]?.leagues ?? [];
                const d1 = leagues.find((l) => l.tier === 1);
                const d2 = leagues.find((l) => l.tier === 2);
                const api = apiByIso[c.iso]?.[0];
                const local = standingsIndexOf(c.iso);
                return (
                  <tr key={c.iso}>
                    <td>
                      <Link to={`/country/${c.slug}`} style={{ display: "inline-flex", alignItems: "center", gap: 8, color: "var(--text)", fontWeight: 700 }}>
                        <Flag iso={c.iso} /> {c.name}
                      </Link>
                    </td>
                    <td>
                      {d1 ? (
                        <Link to={`/country/${c.slug}/league/${d1.id}`} style={{ color: "var(--blue)", display: "inline-flex", alignItems: "center", gap: 8 }}><EntityLogo src={leagueLogoUrl(d1.id)} name={d1.name} size={22} />{d1.name}</Link>
                      ) : <span className="dim">{t("pages.country.pending")}</span>}
                      {d1?.season && <span className="mn" style={{ marginLeft: 6, fontSize: "var(--fs-xs)" }}>{d1.season}</span>}
                    </td>
                    <td className="c mn">{d1?.teams.length || "—"}</td>
                    <td>{d2 ? leagueLabel(d2, t) : <span className="dim">—</span>}</td>
                    <td className="r">
                      {api
                        ? <Link to={`/league/${api.id}`}><Badge variant="green">{t("browse.viewStandings", "View standings")}</Badge></Link>
                        : local
                          ? <Link to={`/country/${c.slug}/league/${local.league}?tab=standings`} title={local.leader ? t("standings.leader", { team: local.leader, defaultValue: "Leader: {{team}}" }) : undefined}><Badge variant="blue">{t("browse.viewStandings", "View standings")} · {local.seasons[0]}</Badge></Link>
                          : <Badge variant="dim">{t("pages.country.pending")}</Badge>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Card>
      </div>
    </div>
  );
};

export default LeaguesDirectoryPage;
