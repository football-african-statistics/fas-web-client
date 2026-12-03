import { useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";
import PageHero from "../../../components/molecules/PageHero";
import LeagueLeaders from "../../country/components/LeagueLeaders";
import { leaguesFor, leagueLabel, isWomenLeague } from "../../country/data/countryLeagues";
import { AFRICA_COUNTRY_LIST } from "../../map/data/africaCountries";
import MATCHES_INDEX from "../../country/data/matchesIndex.json";
import { loadAllApiCountries } from "../../apiData/data/apiCountryStore";
import { apiLeaguesOf } from "../../apiData/data/apiRegistry";
import { useApiCountry } from "../../apiData/hooks/useApiCountry";

/**
 * Estadísticas (`/stats`): goleadores, asistentes y minutos de la liga elegida
 * con el mismo bloque que las páginas de liga (LeagueLeaders). El selector
 * reúne, por país, las ligas con equipos de Wikipedia/ESPN y las de la API.
 * Por defecto, la primera liga de la API o, sin ella, una liga con partidos de
 * ESPN. `?league=<ISO>|<id>` fija la elegida.
 */
const StatsHubPage = () => {
  const { t } = useTranslation();
  const [params, setParams] = useSearchParams();
  // Carga las ligas de la API de todos los países (para el selector).
  const api = useQuery({ queryKey: ["allApiCountries"], queryFn: loadAllApiCountries, staleTime: Infinity });

  const groups = [...AFRICA_COUNTRY_LIST]
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((c) => ({
      country: c,
      leagues: [
        ...(leaguesFor(c.iso)?.leagues ?? []).filter((l) => !l.api && l.teams.length && !isWomenLeague(l)),
        ...apiLeaguesOf(c.iso).filter((l) => !l.cup),
      ],
    }))
    .filter((g) => g.leagues.length);

  const firstApi = (api.data ?? []).map((c) => ({ iso: c.iso, league: c.leagues.find((l) => !l.cup) })).find((x) => x.league);
  const espnIso = Object.keys(MATCHES_INDEX)[0];
  const fallback = firstApi
    ? `${firstApi.iso}|${firstApi.league.id}`
    : espnIso ? `${espnIso}|${MATCHES_INDEX[espnIso].league}` : null;
  const value = params.get("league") ?? fallback;
  const [iso, leagueId] = String(value ?? "").split("|");
  useApiCountry(iso || null);
  const group = groups.find((g) => g.country.iso === iso);
  const league = group?.leagues.find((l) => l.id === leagueId) ?? null;

  return (
    <div>
      <PageHero
        eyebrow={t("nav2.stats", "Statistics")}
        title={`📈 ${t("nav2.stats", "Statistics")}`}
        subtitle={t("nav2.statsSub", "Continental rankings")}
      />
      <div className="wrap">
        <div style={{ marginBottom: 14, maxWidth: 420 }}>
          <label style={{ display: "block", fontSize: "var(--fs-xs)", color: "var(--text3)", textTransform: "uppercase", letterSpacing: ".5px", marginBottom: 6 }} htmlFor="stats-league">
            {t("pages.club.kCompetition", "Competition")}
          </label>
          <select id="stats-league" className="dash-select" value={value ?? ""} onChange={(e) => setParams({ league: e.target.value }, { replace: true })}>
            {groups.map((g) => (
              <optgroup key={g.country.iso} label={g.country.name}>
                {g.leagues.map((l) => <option key={l.id} value={`${g.country.iso}|${l.id}`}>{leagueLabel(l, t)}{l.season ? ` · ${l.season}` : ""}</option>)}
              </optgroup>
            ))}
          </select>
        </div>
        {league && group
          ? <LeagueLeaders key={league.id} iso={group.country.iso} league={league} countrySlug={group.country.slug} row />
          : <div className="dash-empty">{api.isLoading ? t("status.loading", "Loading…") : t("leaders.empty", "No data yet.")}</div>}
      </div>
    </div>
  );
};

export default StatsHubPage;
