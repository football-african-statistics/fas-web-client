import { useQuery } from "@tanstack/react-query";
import { COUNTRY_LEAGUES, clubSlug, findClubAnywhere } from "../../country/data/countryLeagues";
import { loadCountrySquads, toPlayer } from "../../country/hooks/useCountrySquads";
import { AFRICA_COUNTRIES } from "../../map/data/africaCountries";
import { playerProfile, playerPath } from "../../player/data/playerProfile";
import { playerTransfers } from "../../player/data/playerSeason";

/*
 * Centro de traspasos: los traspasos de todos los jugadores de las plantillas
 * de las ligas africanas, calculados igual que en la ficha de cada jugador y
 * en la pestaña Traspasos de cada club (playerTransfers sobre su trayectoria:
 * real de Wikipedia cuando la hay; importes generados).
 */

/** Club de nuestras ligas a partir del nombre que trae la trayectoria (o null); primero en el país de la liga del jugador. */
const clubRef = (name, iso) => {
  const hit = name ? findClubAnywhere(name, { prefer: iso }) : null;
  return hit ? { iso: hit.iso, name: hit.club.name, path: `/country/${AFRICA_COUNTRIES[hit.iso]?.slug}/club/${clubSlug(hit.club.name)}` } : null;
};

/**
 * [{ id, year, type, fee, player: { name, pos, nat, path }, iso (liga del
 * club actual), from, to, fromClub?, toClub? }] del más reciente al más antiguo.
 */
export const loadTransfers = async () => {
  const { default: realAll } = await import("../../player/data/leaguePlayers.json");
  const isos = Object.keys(COUNTRY_LEAGUES);
  const squads = await Promise.all(isos.map((iso) => loadCountrySquads(iso).then((s) => [iso, s])));
  const rows = [];
  for (const [iso, byClub] of squads) {
    const country = AFRICA_COUNTRIES[iso];
    const real = realAll[iso] ?? {};
    for (const [club, data] of Object.entries(byClub ?? {})) {
      for (const row of data?.squad ?? []) {
        const pl = toPlayer(row);
        const p = playerProfile({ iso, club, player: pl, real: real[clubSlug(club)]?.[clubSlug(pl.name)], country: country?.name });
        const list = playerTransfers({ iso, club, player: p, clubs: p.clubs, loanFrom: p.loanFrom });
        list.forEach((r, i) => {
          if (r.type === "promotion") return;
          rows.push({
            id: `${iso}|${club}|${pl.name}|${i}`, year: r.year, type: r.type, fee: r.fee, iso,
            player: { name: pl.name, pos: pl.pos, nat: pl.nat, path: playerPath(country?.slug, club, pl.name) },
            from: r.from, to: r.to, fromClub: clubRef(r.from, iso), toClub: clubRef(r.to, iso),
          });
        });
      }
    }
  }
  return rows.sort((a, b) => (b.year ?? 0) - (a.year ?? 0) || b.fee - a.fee);
};

export function useTransfers() {
  return useQuery({ queryKey: ["transfersCentre"], queryFn: loadTransfers, staleTime: Infinity });
}

/** Temporada de traspasos más reciente con movimientos. */
export const latestYear = (rows) => rows.reduce((y, r) => Math.max(y, r.year ?? 0), 0) || null;
