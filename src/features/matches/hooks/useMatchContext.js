/**
 * Resuelve el contexto de un partido de la API (nombres de equipos, estadio y
 * competición) a partir de listas amplias en cache, como hace ClubPage.
 * La competición se obtiene por Match → Fixture → Stage → Competition.
 */
import { useMemo } from "react";
import { useFixtures } from "./useMatches";
import { useStages, useCompetitions } from "../../competitions/hooks/useCompetitions";
import { useStadiums } from "../../locations/hooks/useLocations";
import { useTeamLookup } from "../../competitions/hooks/useEntityLookup";

const indexById = (items) => new Map((items ?? []).map((x) => [x.id, x]));

/** @returns {{ teamName: (id)=>string|undefined, venueName: (id)=>string|undefined, stadiumOf: (id)=>object|null, leagueOf: (match)=>string|undefined }} */
export function useMatchContext() {
  const team = useTeamLookup();
  const fixtures = useFixtures({ page: 1, limit: 500 });
  const stages = useStages({ page: 1, limit: 200 });
  const competitions = useCompetitions({ page: 1, limit: 200 });
  const stadiums = useStadiums({ page: 1, limit: 300 });

  return useMemo(() => {
    const fixturesById = indexById(fixtures.data?.items);
    const stagesById = indexById(stages.data?.items);
    const competitionsById = indexById(competitions.data?.items);
    const stadiumsById = indexById(stadiums.data?.items);
    return {
      teamName: (id) => team(id)?.name,
      venueName: (id) => stadiumsById.get(id)?.name,
      stadiumOf: (id) => stadiumsById.get(id) ?? null,
      leagueOf: (match) => {
        const stage = stagesById.get(fixturesById.get(match.fixtureId)?.stageId);
        return competitionsById.get(stage?.competitionId)?.name;
      },
    };
  }, [team, fixtures.data, stages.data, competitions.data, stadiums.data]);
}
