import { useQuery } from "@tanstack/react-query";
import { COUNTRY_LEAGUES, isWomenClub } from "../../country/data/countryLeagues";
import { playerValue } from "../../country/data/clubProfile";
import { loadCountrySquads, toPlayer } from "../../country/hooks/useCountrySquads";
import { AFRICA_COUNTRIES } from "../../map/data/africaCountries";
import { playerPath } from "../../player/data/playerProfile";
import { FIFA_CODES } from "../../country/data/fifaCodes";
import { loadNationalPlayers, nationalPlayerPath } from "../../abroad/data/abroad";

/*
 * Ranking de valor de mercado con todos los jugadores que tiene FAS: las
 * plantillas reales de los clubes de las ligas africanas (masculinas y
 * femeninas) y los convocados de las selecciones que juegan fuera de África.
 * Los valores son generados (no hay fuente reutilizable), los mismos que
 * muestran las fichas de jugador y de club.
 */

const ISO_OF_FIFA = Object.fromEntries(Object.entries(FIFA_CODES).map(([iso, code]) => [code, iso]));

/**
 * [{ key, name, pos, nation (ISO o null), gender, value, club, clubIso,
 * host (país del club si es fuera de África), abroad, path }].
 */
export const loadValuedPlayers = async () => {
  const isos = Object.keys(COUNTRY_LEAGUES);
  const squads = await Promise.all(isos.map((iso) => loadCountrySquads(iso).then((s) => [iso, s])));
  const league = squads.flatMap(([iso, byClub]) => Object.entries(byClub ?? {}).flatMap(([club, data]) => (data?.squad ?? []).map((row) => {
    const p = toPlayer(row);
    return {
      key: `${iso}|${club}|${p.name}`, name: p.name, pos: p.pos, nation: ISO_OF_FIFA[p.nat] ?? null, nat: p.nat,
      gender: isWomenClub(iso, club) ? "women" : "men", value: playerValue(iso, club, p),
      club, clubIso: iso, host: null, abroad: false, path: playerPath(AFRICA_COUNTRIES[iso]?.slug, club, p.name),
    };
  })));
  const abroad = (await loadNationalPlayers()).filter((p) => p.host).map((p) => ({
    key: `nt|${p.nation}|${p.gender}|${p.slug}`, name: p.name, pos: p.pos, nation: p.nation, gender: p.gender, value: p.value,
    club: p.club, clubIso: null, host: p.host, abroad: true, born: p.born, path: nationalPlayerPath(p.nation, p.name, p.gender),
  }));
  return [...league, ...abroad].sort((a, b) => b.value - a.value);
};

export function useValuedPlayers() {
  return useQuery({ queryKey: ["valuedPlayers"], queryFn: loadValuedPlayers, staleTime: Infinity });
}

/** Suma de valores por clave, de mayor a menor: [[clave, total, n]]. */
export const sumBy = (list, key) => {
  const m = new Map();
  for (const x of list) {
    const k = key(x);
    if (k == null) continue;
    const cur = m.get(k) ?? [0, 0];
    m.set(k, [cur[0] + x.value, cur[1] + 1]);
  }
  return [...m.entries()].map(([k, [v, n]]) => [k, v, n]).sort((a, b) => b[1] - a[1]);
};
