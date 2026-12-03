import { matchesForLeague } from "../../apiData/data/apiRegistry";
import { useApiCountry } from "../../apiData/hooks/useApiCountry";
import { Link, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import PageHero from "../../../components/molecules/PageHero";
import { Card, CardHead, CardBody } from "../../../components/atoms/Card";
import { useAfricaCountries } from "../../map/hooks/useAfricaCountries";
import { flagUrl } from "../../map/data/countryCentroids";
import { leaguesFor, clubSlug } from "../data/countryLeagues";
import { useCountryStandings } from "../hooks/useCountryStandings";
import { useLeagueMatches, resultsOf, fixturesOf } from "../hooks/useLeagueMatches";
import { useLeagueStats } from "../hooks/useClubMatches";
import { leadersOf } from "../data/leagueStats";
import { MatchesByDay } from "../components/LeagueLists";
import ClubCrest from "../components/ClubCrest";
import { playerPath } from "../../player/data/playerProfile";
import StatusMessage from "../../../components/molecules/StatusMessage";
import { useUrlParams } from "../../../lib/useUrlParams";

const TEAM_PARAM = { team: "" };
const SECTIONS = ["scorers", "assists", "minutes", "fixtures", "results"];
const LEADERS = ["scorers", "assists", "minutes"];
const TITLES = { scorers: "Top scorers", assists: "Top assists", minutes: "Most minutes", fixtures: "Upcoming matches", results: "Recent activity" };
const KEYS = { scorers: "leagueActivity.topScorers", assists: "leaders.topAssists", minutes: "leaders.mostMinutes", fixtures: "leagueActivity.upcoming", results: "leagueActivity.recent" };
const VALUE = { scorers: "leagueActivity.goals", assists: "leaders.assists", minutes: "player.minutes" };

/**
 * Vista completa de una sección de la liga
 * (`/country/:slug/league/:league/:section`): todos los goleadores, todo el
 * calendario pendiente o todos los resultados (por día, con goles, expulsiones
 * y estadio), con filtro por equipo en los partidos.
 */
const CountryLeagueSectionPage = () => {
  const { slug, league: leagueId, section } = useParams();
  const { t } = useTranslation();
  const { bySlug } = useAfricaCountries();
  const country = bySlug[slug] ?? null;
  const iso = country?.iso ?? null;
  const apiCountry = useApiCountry(iso);
  const league = leaguesFor(iso)?.leagues.find((l) => l.id === leagueId) ?? null;
  const standings = useCountryStandings(league ? iso : null);
  const matches = useLeagueMatches(league ? iso : null);
  // Equipo elegido en la URL (`?team=`): se conserva al volver.
  const [{ team }, update] = useUrlParams(TEAM_PARAM);
  const setTeam = (v) => update({ team: v });
  const stats = useLeagueStats(iso, league);

  if (!league && apiCountry.isLoading) return <div className="wrap"><StatusMessage kind="loading" /></div>;
  if (!league || !SECTIONS.includes(section)) {
    return <div className="wrap"><StatusMessage kind="notFound" title={t("pages.country.leagueNotFound", "League not found.")} /></div>;
  }

  const m = matchesForLeague(league, matches.data);
  const isLeaders = LEADERS.includes(section);
  const leaders = isLeaders ? leadersOf({ kind: section, stats: stats.players, standings: standings.data, espn: matches.data, leagueId: league.id, season: stats.season }) : null;
  const all = section === "results" ? resultsOf(m) : section === "fixtures" ? fixturesOf(m) : [];
  const teams = isLeaders
    ? [...new Set((leaders?.rows ?? []).map((r) => r.team ?? r.club).filter(Boolean))].sort()
    : [...new Set(all.flatMap((x) => [x.home.team, x.away.team]))].sort();
  const list = team ? all.filter((x) => x.home.team === team || x.away.team === team) : all;
  const leaderRows = (leaders?.rows ?? []).filter((r) => !team || (r.team ?? r.club) === team);
  const statOf = (r) => stats.players.find((p) => p.club === r.club && p.name === r.name);
  const loading = standings.isLoading || matches.isLoading || (isLeaders && stats.isLoading);
  const season = isLeaders ? leaders?.season ?? stats.season : m?.season;

  return (
    <div>
      <PageHero
        style={{ background: "var(--bg2)" }}
        eyebrow={(
          <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
            <img src={flagUrl(iso)} alt="" style={{ width: 18, height: 12, objectFit: "cover", borderRadius: 2 }} />
            {country.name} · {league.name}
          </span>
        )}
        title={t(KEYS[section], TITLES[section])}
        subtitle={season ? t("pages.country.seasonLabel", { season, defaultValue: "Season {{season}}" }) : undefined}
      />
      <div className="wrap">
        <div role="tablist" style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 12 }}>
          {SECTIONS.map((s) => (
            <Link
              key={s}
              to={`/country/${slug}/league/${leagueId}/${s}`}
              role="tab"
              aria-selected={s === section}
              className={`dash-btn ${s === section ? "dash-btn-g" : "dash-btn-o"}`}
              style={{ textDecoration: "none" }}
              onClick={() => setTeam("")}
            >
              {t(KEYS[s], TITLES[s])}
            </Link>
          ))}
        </div>
        <Card>
          <CardHead
            title={t(KEYS[section], TITLES[section])}
          />
          <CardBody>
            {loading ? <StatusMessage kind="loading" /> : isLeaders ? (
              leaders.rows.length === 0 ? <div className="dash-empty">{t("leaders.empty", "No data yet.")}</div> : (
                <>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap", marginBottom: 12 }}>
                    <label style={{ fontSize: 12, color: "var(--text2)", display: "inline-flex", alignItems: "center", gap: 6 }}>
                      {t("leagueActivity.team", "Team")}
                      <select value={team} onChange={(e) => setTeam(e.target.value)} className="dash-select">
                        <option value="">{t("leagueActivity.allTeams", "All teams")}</option>
                        {teams.map((x) => <option key={x} value={x}>{x}</option>)}
                      </select>
                    </label>
                    <span className="mn" style={{ fontSize: "var(--fs-sm)" }}>{t("leaders.count", { count: leaderRows.length, defaultValue: "{{count}} players" })}</span>
                  </div>
                  <div style={{ overflowX: "auto" }}>
                    <table>
                      <thead><tr><th style={{ width: 34 }}>#</th><th>{t("leagueActivity.player", "Player")}</th><th>{t("standings.club", "Club")}</th><th className="c">{t("browse.position", "Pos")}</th><th className="c">{t("player.apps", "Appearances")}</th><th style={{ textAlign: "right" }}>{t(VALUE[section], TITLES[section])}</th></tr></thead>
                      <tbody>
                        {leaderRows.map((r) => {
                          const st = statOf(r);
                          return (
                            <tr key={`${r.club ?? r.team}-${r.name}`}>
                              <td><span className={`pos ${r.rank === 1 ? "g" : ""}`}>{r.rank}</span></td>
                              <td style={{ fontWeight: 700 }}>{st ? <Link to={playerPath(slug, r.club, r.name)} style={{ color: "var(--text)" }}>{r.name}</Link> : r.name}</td>
                              <td style={{ whiteSpace: "nowrap" }}><span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}><ClubCrest iso={iso} name={r.club ?? r.team ?? "?"} size={16} />{r.team ?? r.club ?? "—"}</span></td>
                              <td className="c"><span className="pr-pos">{st?.pos ?? r.pos ?? "—"}</span></td>
                              <td className="c"><span className="mn">{st?.apps ?? "—"}</span></td>
                              <td style={{ textAlign: "right" }}><span className="pts">{section === "minutes" ? `${r.value.toLocaleString()}'` : r.value}</span></td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </>
              )
            ) : all.length === 0 ? (
              <div className="dash-empty">
                {section === "fixtures"
                  ? t("leagueActivity.noFixtures", "Pending: no public source publishes this league's fixtures yet.")
                  : t("leagueActivity.noResults", "Pending: no public source publishes this league's results yet.")}
              </div>
            ) : (
              <>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap", marginBottom: 12 }}>
                  <label style={{ fontSize: 12, color: "var(--text2)", display: "inline-flex", alignItems: "center", gap: 6 }}>
                    {t("leagueActivity.team", "Team")}
                    <select value={team} onChange={(e) => setTeam(e.target.value)} className="dash-select">
                      <option value="">{t("leagueActivity.allTeams", "All teams")}</option>
                      {teams.map((x) => <option key={x} value={x}>{x}</option>)}
                    </select>
                  </label>
                  <span className="mn" style={{ fontSize: "var(--fs-sm)" }}>{t("leagueActivity.count", { count: list.length, defaultValue: "{{count}} matches" })}</span>
                </div>
                <MatchesByDay matches={list} iso={iso} countrySlug={slug} summaryTo={section === "results" ? (x) => (x.home.club ? `/country/${slug}/club/${clubSlug(x.home.club)}/match/${x.id}` : null) : undefined} />
              </>
            )}
          </CardBody>
        </Card>
      </div>
    </div>
  );
};

export default CountryLeagueSectionPage;
