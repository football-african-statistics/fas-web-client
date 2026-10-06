import { useQuery } from "@tanstack/react-query";
import { leaguesFor, isWomenLeague } from "../data/countryLeagues";

/*
 * Plantillas y entrenadores reales de los clubes de cada país (Wikipedia,
 * extraídos el 2026-10-04), un JSON por país en data/squads/<iso>.json. Se
 * cargan bajo demanda para no engordar el bundle inicial. Se añaden las
 * plantillas de los clubes de la liga femenina del país (women/data/womenSquads.js).
 *
 * Forma: { [nombre del club]: { wiki, revised, coach, coachRole?, squad: [[dorsal, pos, nac, nombre, rol?, nota?]] } }
 */
const LOADERS = import.meta.glob("../data/squads/*.json", { import: "default" });

export const loadCountrySquads = async (iso) => {
  const load = LOADERS[`../data/squads/${String(iso).toLowerCase()}.json`];
  const men = load ? await load() : {};
  // Liga femenina: plantillas de sus clubes (internacionales reales + generadas).
  const women = leaguesFor(iso)?.leagues.find(isWomenLeague);
  if (!women) return men;
  const [{ default: nt }, { womenSquadsFor }] = await Promise.all([import("../../nationalTeams/data/nationalSquads.json"), import("../../women/data/womenSquads")]);
  return { ...men, ...womenSquadsFor(iso, women, nt) };
};

/** Plantillas y entrenadores de los clubes de un país (ISO alpha-2). */
export function useCountrySquads(iso) {
  return useQuery({
    queryKey: ["countrySquads", iso],
    queryFn: () => loadCountrySquads(iso),
    enabled: Boolean(iso),
    staleTime: Infinity,
  });
}

/** Jugador en forma de objeto a partir de la fila compacta del JSON. */
export const toPlayer = ([no, pos, nat, name, role, note]) => ({ no, pos, nat, name, role: role ?? null, loanFrom: note?.startsWith("loan:") ? note.slice(5) : null });
