import PropTypes from "prop-types";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Card, CardHead, CardBody } from "../../../components/atoms/Card";
import { useLeagueMatches, resultsOf, fixturesOf } from "../hooks/useLeagueMatches";
import { MatchRow } from "./LeagueLists";
import { clubSlug } from "../data/countryLeagues";
import { matchesForLeague } from "../../apiData/data/apiRegistry";

/** Temporada a la que corresponden los datos de la tarjeta. */
const SeasonLine = ({ season }) => {
  const { t } = useTranslation();
  return season ? <div style={{ marginTop: 8, fontSize: "var(--fs-sm)", color: "var(--text3)" }}>{t("pages.country.seasonLabel", { season, defaultValue: "Season {{season}}" })}</div> : null;
};
SeasonLine.propTypes = { season: PropTypes.string };

const ViewAll = ({ to }) => {
  const { t } = useTranslation();
  return <Link to={to} style={{ fontSize: "var(--fs-sm)", color: "var(--blue)", fontWeight: 700 }}>{t("leagueActivity.viewAll", "View all")} →</Link>;
};
ViewAll.propTypes = { to: PropTypes.string.isRequired };

/** Cabecera derecha: "Ver todo" (si hay datos). */
const Head = ({ view }) => (view ? <ViewAll to={view} /> : null);
Head.propTypes = { view: PropTypes.string };

/** Resumen de un partido de liga: desde la ficha del club local (si está en la liga). */
const summaryOf = (countrySlug) => (m) => (m.home.club ? `/country/${countrySlug}/club/${clubSlug(m.home.club)}/match/${m.id}` : null);

const Pending = ({ children }) => <div className="dash-empty" style={{ fontSize: 12 }}>{children}</div>;
Pending.propTypes = { children: PropTypes.node };

/** Partidos de la liga (ESPN) que corresponden a esta liga, o null. */
const useMatchesOf = (iso, leagueId) => {
  const matches = useLeagueMatches(iso).data;
  return matchesForLeague(leagueId, matches);
};

/** Próximos partidos de la liga (ESPN). Sin fuente → "pendiente". */
export const LeagueFixtures = ({ iso, leagueId, countrySlug }) => {
  const { t } = useTranslation();
  const matches = useMatchesOf(iso, leagueId);
  const fixtures = matches ? fixturesOf(matches).slice(0, 10) : [];
  return (
    <Card>
      <CardHead title={`📅 ${t("leagueActivity.upcoming", "Upcoming matches")}`} right={<Head view={fixtures.length ? `/country/${countrySlug}/league/${leagueId}/fixtures` : null} />} />
      <CardBody>
        {fixtures.length
          ? <>{fixtures.map((m) => <MatchRow key={m.id} m={m} iso={iso} countrySlug={countrySlug} />)}<SeasonLine season={matches.season} /></>
          : <Pending>{t("leagueActivity.noFixtures", "Pending: no public source publishes this league's fixtures yet.")}</Pending>}
      </CardBody>
    </Card>
  );
};

/** Actividad reciente: últimos resultados de la liga (ESPN), con su resumen. */
export const LeagueResults = ({ iso, leagueId, countrySlug }) => {
  const { t } = useTranslation();
  const matches = useMatchesOf(iso, leagueId);
  const results = matches ? resultsOf(matches).slice(0, 10) : [];
  return (
    <Card>
      <CardHead title={`🕑 ${t("leagueActivity.recent", "Recent activity")}`} right={<Head view={results.length ? `/country/${countrySlug}/league/${leagueId}/results` : null} />} />
      <CardBody>
        {results.length
          ? <>{results.map((m) => <MatchRow key={m.id} m={m} iso={iso} countrySlug={countrySlug} summaryTo={summaryOf(countrySlug)} />)}<SeasonLine season={matches.season} /></>
          : <Pending>{t("leagueActivity.noResults", "Pending: no public source publishes this league's results yet.")}</Pending>}
      </CardBody>
    </Card>
  );
};

const activityProps = { iso: PropTypes.string.isRequired, leagueId: PropTypes.string.isRequired, countrySlug: PropTypes.string.isRequired };
LeagueFixtures.propTypes = activityProps;
LeagueResults.propTypes = activityProps;
