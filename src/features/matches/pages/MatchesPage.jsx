import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";
import PageHero from "../../../components/molecules/PageHero";
import { Card, CardHead, CardBody } from "../../../components/atoms/Card";
import Badge from "../../../components/atoms/Badge";
import { MatchRow } from "../../country/components/LeagueLists";
import { Flag } from "../../country/components/CountryBrowse";
import { leagueLabel, clubSlug } from "../../country/data/countryLeagues";
import { resultsOf, fixturesOf } from "../../country/hooks/useLeagueMatches";
import { loadAllCompetitionMatches } from "../data/allCompetitionMatches";
import StatusMessage from "../../../components/molecules/StatusMessage";
import { useUrlParams } from "../../../lib/useUrlParams";
import { IconText } from "../../../components/atoms/Icon";

const VIEW_PARAM = { view: "results" };
const PER_LEAGUE = 8;


/**
 * Partidos (`/matches`): resultados recientes y próximos partidos de cada
 * competición (ESPN + API), con las filas de las páginas de liga. Cada partido
 * jugado enlaza a su resumen en la ficha del club local.
 */
const MatchesPage = () => {
  const { t } = useTranslation();
  // Pestaña en la URL (`?view=`): se conserva al volver de un partido.
  const [{ view: tab }, update] = useUrlParams(VIEW_PARAM);
  const setTab = (v) => update({ view: v });
  const all = useQuery({ queryKey: ["allCompetitionMatches"], queryFn: loadAllCompetitionMatches, staleTime: 5 * 60_000 });

  const blocks = (all.data ?? [])
    .map((c) => {
      const rows = tab === "results" ? resultsOf(c.data) : fixturesOf(c.data);
      return { ...c, rows: rows.slice(0, PER_LEAGUE), total: rows.length };
    })
    .filter((c) => c.rows.length)
    // Lo más reciente (o lo más próximo) primero.
    .sort((a, b) => (tab === "results"
      ? String(b.rows[0].date).localeCompare(String(a.rows[0].date))
      : String(a.rows[0].date).localeCompare(String(b.rows[0].date))));

  const summaryOf = (c) => (m) => (m.home.club ? `/country/${c.slug}/club/${clubSlug(m.home.club)}/match/${m.id}` : null);

  return (
    <div>
      <PageHero
        style={{ background: "var(--bg2)" }}
        eyebrow={t("nav2.matches", "Matches")}
        title={`📅 ${t("leagueActivity.hubTitle", "Results and fixtures")}`}
        subtitle={t("leagueActivity.hubSub", "Latest results and upcoming matches of African competitions.")}
      />
      <div className="wrap">
        <div role="tablist" style={{ display: "flex", gap: 6, marginBottom: 14 }}>
          {[["results", `🕑 ${t("leagueActivity.resultsTab", "Results")}`], ["fixtures", `📅 ${t("leagueActivity.upcoming", "Upcoming matches")}`]].map(([id, label]) => (
            <button key={id} type="button" role="tab" aria-selected={tab === id} className={`dash-btn ${tab === id ? "dash-btn-g" : "dash-btn-o"}`} onClick={() => setTab(id)}>
              <IconText text={label} size={14} />
            </button>
          ))}
        </div>

        {all.isLoading && <StatusMessage kind="loading" />}
        {!all.isLoading && blocks.length === 0 && (
          <div className="dash-empty">{tab === "results" ? t("leagueActivity.noResults") : t("leagueActivity.noFixtures")}</div>
        )}

        <div className="grid-2 grid-half">
          {blocks.map((c) => (
            <Card key={`${c.iso}-${c.league.id}`} style={{ marginBottom: 14 }}>
              <CardHead
                title={(
                  <Link to={`/country/${c.slug}/league/${c.league.id}`} style={{ color: "inherit", display: "inline-flex", alignItems: "center", gap: 8 }}>
                    <Flag iso={c.iso} /> {leagueLabel(c.league, t)}
                  </Link>
                )}
                right={(
                  <span style={{ display: "inline-flex", gap: 6, alignItems: "center" }}>
                    {c.league.cup && <Badge variant="gold">{t("pages.country.cupLabel", "Cup")}</Badge>}
                    {c.total > c.rows.length && (
                      <Link to={`/country/${c.slug}/league/${c.league.id}/${tab === "results" ? "results" : "fixtures"}`} style={{ fontSize: "var(--fs-sm)", color: "var(--blue)", fontWeight: 700 }}>
                        {t("leagueActivity.viewAll", "View all")} →
                      </Link>
                    )}
                  </span>
                )}
              />
              <CardBody>
                {c.rows.map((m) => <MatchRow key={m.id} m={m} iso={c.iso} countrySlug={c.slug} summaryTo={summaryOf(c)} />)}
              </CardBody>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
};

export default MatchesPage;
