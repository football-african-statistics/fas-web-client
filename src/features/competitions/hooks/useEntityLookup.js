/**
 * Resolución de ids → entidad para los read models de competiciones, que solo
 * traen `teamId` / `playerId`. Siguen el mismo enfoque que ClubPage: una página
 * amplia de la lista en cache de react-query y búsqueda en cliente.
 */
import { useMemo } from "react";
import { useTeams } from "../../teams/hooks/useTeams";
import { usePlayers } from "../../players/hooks/usePlayers";

/** Devuelve `(teamId) => team | undefined`. */
export function useTeamLookup() {
  const teams = useTeams({ page: 1, limit: 300 });
  return useMemo(() => {
    const byId = new Map((teams.data?.items ?? []).map((t) => [t.id, t]));
    return (id) => byId.get(id);
  }, [teams.data]);
}

/** Devuelve `(playerId) => player | undefined`. */
export function usePlayerLookup() {
  const players = usePlayers({ page: 1, limit: 500 });
  return useMemo(() => {
    const byId = new Map((players.data?.items ?? []).map((p) => [p.id, p]));
    return (id) => byId.get(id);
  }, [players.data]);
}
