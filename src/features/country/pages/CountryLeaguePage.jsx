import { Link, useParams, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { leagueLogoUrl } from "../data/leagueLogos";
import EntityLogo from "../../../components/atoms/EntityLogo";
import PageHero from "../../../components/molecules/PageHero";
import Badge from "../../../components/atoms/Badge";
import { useAfricaCountries } from "../../map/hooks/useAfricaCountries";
import { flagUrl } from "../../map/data/countryCentroids";
import { leaguesFor } from "../data/countryLeagues";
import { useCountrySquads } from "../hooks/useCountrySquads";
import { LeagueTeamsSection } from "../components/CountryLeagues";
import LeagueStandings from "../components/LeagueStandings";
import { LeagueFixtures, LeagueResults } from "../components/LeagueActivity";
import LeagueLeaders from "../components/LeagueLeaders";
import { standingsIndexOf } from "../hooks/useCountryStandings";

/**
 * Vista de una liga nacional (`/country/:slug/league/:league`). Pestañas
 * (`?tab=`): Equipos por liga (por defecto: cuadrícula de equipos con ciudad,
 * grupo, entrenador y nº de jugadores, cada uno enlazado a su ficha),
 * Clasificación (data/standings.json), Próximos partidos y Actividad reciente
 * (ESPN). Los líderes (goles, asistencias, minutos) quedan fijos a la derecha.
 * Datos de data/countryLeagues.js + data/squads/<iso>.json mientras la API no
 * tenga las competiciones y equipos de cada país.
 */
const CountryLeaguePage = () => {
  const { slug, league: leagueId } = useParams();
  const { t } = useTranslation();
  const { bySlug } = useAfricaCountries();
  const country = bySlug[slug] ?? null;
  const data = leaguesFor(country?.iso);
  const league = data?.leagues.find((l) => l.id === leagueId && l.teams.length > 0) ?? null;
  const squads = useCountrySquads(league ? country.iso : null).data;
  const [params, setParams] = useSearchParams();
  const tabs = [
    ["teams", `🏟 ${t("pages.country.teamsByLeague", "Teams by league")}`],
    ["standings", `📊 ${t("standings.title", "Standings")}`],
    ["fixtures", `📅 ${t("leagueActivity.upcoming", "Upcoming matches")}`],
    ["results", `🕑 ${t("leagueActivity.recent", "Recent activity")}`],
  ];
  const tab = tabs.some(([id]) => id === params.get("tab")) ? params.get("tab") : tabs[0][0];
  const hasStandings = league ? standingsIndexOf(country.iso)?.league === league.id : false;

  const back = (
    <div style={{ marginBottom: 12 }}>
      <Link to={`/country/${slug}`} style={{ fontSize: 12, color: "var(--blue)" }}>← {country?.name ?? t("pages.countryClub.backToCountry", "Back to country")}</Link>
    </div>
  );

  if (!league) {
    return (
      <div className="wrap">
        {back}
        <div className="dash-empty">{t("pages.country.leagueNotFound", "League not found.")}</div>
      </div>
    );
  }

  return (
    <div>
      <PageHero
        style={{ background: "var(--bg2)" }}
        eyebrow={(
          <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
            <img src={flagUrl(country.iso)} alt="" style={{ width: 18, height: 12, objectFit: "cover", borderRadius: 2 }} />
            {country.name}
          </span>
        )}
        title={<span style={{ display: "inline-flex", alignItems: "center", gap: 14 }}><EntityLogo src={leagueLogoUrl(league.id)} name={league.name} size={56} />{league.name}</span>}
        subtitle={[
          league.sponsorName,
          league.season ? t("pages.country.seasonLabel", { season: league.season, defaultValue: "Season {{season}}" }) : null,
          t("pages.country.clubsCount", { count: league.teams.length, defaultValue: "{{count}} clubs" }),
        ].filter(Boolean).join(" · ")}
        badges={<Badge variant={league.tier === 1 ? "green" : "blue"}>{t("pages.country.tierLabel", { tier: league.tier, defaultValue: "Division {{tier}}" })}</Badge>}
      />
      <div className="wrap">
        {back}
        <div className="league-layout">
          <div style={{ minWidth: 0 }}>
            <div role="tablist" style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 12 }}>
              {tabs.map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={tab === id}
                  className={`dash-btn ${tab === id ? "dash-btn-g" : "dash-btn-o"}`}
                  onClick={() => setParams(id === tabs[0][0] ? {} : { tab: id }, { replace: true })}
                >
                  {label}
                </button>
              ))}
            </div>
            {tab === "teams" && <LeagueTeamsSection data={data} selectedId={league.id} countrySlug={slug} iso={country.iso} squads={squads} />}
            {tab === "standings" && (hasStandings
              ? <LeagueStandings iso={country.iso} leagueId={league.id} countrySlug={slug} />
              : <div className="dash-empty" style={{ fontSize: 12 }}>{t("standings.pending", "Pending: no public source publishes this league's table yet.")}</div>)}
            {tab === "fixtures" && <LeagueFixtures iso={country.iso} leagueId={league.id} countrySlug={slug} />}
            {tab === "results" && <LeagueResults iso={country.iso} leagueId={league.id} countrySlug={slug} />}
          </div>
          <LeagueLeaders iso={country.iso} league={league} countrySlug={slug} />
        </div>
      </div>
    </div>
  );
};

export default CountryLeaguePage;
