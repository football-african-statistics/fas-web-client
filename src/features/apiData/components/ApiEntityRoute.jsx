import PropTypes from "prop-types";
import { Navigate, useParams, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { apiDataOn, findApiEntity } from "../data/apiCountryStore";
import { pathForApiEntity, nationalTeamPath } from "../data/apiPaths";
import { fetchTeam } from "../../teams/api/teamsApi";
import { fetchCompetition } from "../../competitions/api/competitionsApi";
import StatusMessage from "../../../components/molecules/StatusMessage";
import { competitionPath } from "../../competitions/utils/competitionHelpers";

/**
 * Ruta nueva de una entidad de la API, o null:
 *  - en una liga de la API → su página `/country/…`;
 *  - una selección → `/national-teams/:iso`;
 *  - una competición internacional con página propia (AFCON, CAF CL…) → esa página.
 */
const resolveApiPath = async (kind, id) => {
  const found = await findApiEntity(kind, id);
  if (found) return pathForApiEntity(kind, found, id);
  try {
    if (kind === "team") {
      const team = await fetchTeam(id);
      return team?.isNationalTeam ? nationalTeamPath(team) : null;
    }
    if (kind === "competition") {
      const path = competitionPath(await fetchCompetition(id));
      return path.startsWith("/league/") ? null : path;
    }
  } catch {
    return null;
  }
  return null;
};

/**
 * Rutas antiguas de la API (`/club?team=`, `/player/:id`, `/league/:id`,
 * `/match/:id`): si la entidad está en una liga de la API, redirige a su página
 * del menú principal (`/country/…`), que se ve con el mismo diseño que las
 * demás. Si no se encuentra (p. ej. una selección o un equipo sin liga) o
 * `VITE_API_DATA=off`, muestra la página antigua (`fallback`).
 */
const ApiEntityRoute = ({ kind, param, query, fallback, noIdTo }) => {
  const params = useParams();
  const [search] = useSearchParams();
  const id = param ? params[param] : search.get(query);
  const enabled = apiDataOn() && Boolean(id);
  const found = useQuery({
    queryKey: ["apiEntity", kind, id],
    queryFn: () => resolveApiPath(kind, id),
    enabled,
    staleTime: Infinity,
  });
  if (!id && noIdTo) return <Navigate to={noIdTo} replace />;
  if (!enabled) return fallback;
  if (found.isLoading) return <div className="wrap"><StatusMessage kind="loading" /></div>;
  return found.data ? <Navigate to={found.data} replace /> : fallback;
};

ApiEntityRoute.propTypes = {
  kind: PropTypes.oneOf(["team", "player", "competition", "match", "coach"]).isRequired,
  /** Sin id en la ruta: redirige aquí (p. ej. `/coach` → `/coaches`). */
  noIdTo: PropTypes.string,
  /** Parámetro de la ruta con el id (`id`, `competitionId`…). */
  param: PropTypes.string,
  /** O parámetro de la query (`team`). */
  query: PropTypes.string,
  fallback: PropTypes.node.isRequired,
};

export default ApiEntityRoute;
