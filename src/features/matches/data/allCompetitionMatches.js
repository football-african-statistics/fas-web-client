import { leaguesFor } from "../../country/data/countryLeagues";
import { loadLeagueMatches } from "../../country/hooks/useLeagueMatches";
import MATCHES_INDEX from "../../country/data/matchesIndex.json";
import { AFRICA_COUNTRIES } from "../../map/data/africaCountries";
import { loadAllApiCountries } from "../../apiData/data/apiCountryStore";

/**
 * Competiciones con partidos: las ligas que publica ESPN (matches.json) y las
 * ligas y copas de la API, cada una con { iso, slug, league, data } (`data`
 * con la forma de matches.json).
 */
export const loadAllCompetitionMatches = async () => {
  const espn = await Promise.all(Object.keys(MATCHES_INDEX).map(async (iso) => {
    const data = await loadLeagueMatches(iso);
    const league = data ? leaguesFor(iso)?.leagues.find((l) => l.id === data.league) : null;
    return league ? { iso, league, data } : null;
  }));
  const api = (await loadAllApiCountries()).flatMap((c) => c.leagues.map((league) => ({ iso: c.iso, league, data: c.matches[league.id] })));
  return [...espn, ...api]
    .filter((x) => x?.data?.matches?.length)
    .map((x) => ({ ...x, slug: AFRICA_COUNTRIES[x.iso]?.slug }));
};
