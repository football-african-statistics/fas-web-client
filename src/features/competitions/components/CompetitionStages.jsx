import PropTypes from "prop-types";
import { useTranslation } from "react-i18next";
import { Card, CardHead, CardBody } from "../../../components/atoms/Card";
import GroupTable from "./GroupTable";
import TieList from "./TieList";
import { useStandings, useCupBracket } from "../hooks/useCompetitions";
import { useStandingsRealtime } from "../../realtime/hooks/useStandingsRealtime";
import { groupStandings, currentRoundTies } from "../utils/competitionHelpers";

const emptyCard = (title, text) => (
  <Card>
    <CardHead title={title} />
    <CardBody><div className="dash-empty">{text}</div></CardBody>
  </Card>
);

/**
 * Fase de grupos / liga: una GroupTable por grupo con los standings reales.
 * Se resaltan las `promotionSpots` primeras posiciones (clasificados).
 */
const StageGroups = ({ stage }) => {
  const { t } = useTranslation();
  const standings = useStandings(stage.id);
  const realtime = useStandingsRealtime(stage.id);

  if (standings.isLoading) return emptyCard(stage.name, t("comp.loading"));
  const groups = groupStandings(standings.data);
  if (groups.length === 0) return emptyCard(stage.name, t("comp.noStandings"));

  return groups.map((g) => (
    <GroupTable
      key={g.letter ?? stage.id}
      title={`${g.letter ? `${t("comp.group")} ${g.letter}` : stage.name}${
        realtime.lastUpdate ? " · live" : ""
      }`}
      teams={g.rows.map((r) => ({
        name: r.team?.name ?? "—",
        p: r.played,
        pts: r.points,
        hl: r.position <= (stage.promotionSpots ?? 0),
      }))}
    />
  ));
};

/** Fase eliminatoria: cruces de la ronda en curso del cuadro real. */
const StageBracket = ({ stage, variant }) => {
  const { t } = useTranslation();
  const bracket = useCupBracket(stage.id);

  if (bracket.isLoading) return emptyCard(stage.name, t("comp.loading"));
  const ties = currentRoundTies(bracket.data);
  if (ties.length === 0) return emptyCard(stage.name, t("comp.noDraw"));

  return (
    <Card>
      <CardHead title={stage.name} />
      <CardBody>
        <TieList
          variant={variant}
          ties={ties.map((tie) => ({
            id: tie.id,
            a: tie.homeTeam?.name ?? t("comp.tbd"),
            b: tie.awayTeam?.name ?? t("comp.tbd"),
            tag: `${tie.roundName ?? `R${tie.round}`} ${tie.orderInRound}`,
            winner: tie.winnerTeamId
              ? tie.winnerTeamId === tie.homeTeamId ? "a" : "b"
              : undefined,
          }))}
        />
      </CardBody>
    </Card>
  );
};

/**
 * Renderiza todas las fases de una competición de la API, en `sortOrder`:
 * GROUP / ROUND_ROBIN → tablas de posiciones; KNOCKOUT → cuadro.
 */
const CompetitionStages = ({ stages, variant = "gold" }) => (
  <div className="grid-3">
    {stages.map((stage) =>
      stage.stageType === "KNOCKOUT"
        ? <StageBracket key={stage.id} stage={stage} variant={variant} />
        : <StageGroups key={stage.id} stage={stage} />,
    )}
  </div>
);

const stageShape = PropTypes.shape({
  id: PropTypes.string.isRequired,
  name: PropTypes.string,
  stageType: PropTypes.string,
  promotionSpots: PropTypes.number,
});

StageGroups.propTypes = { stage: stageShape.isRequired };
StageBracket.propTypes = { stage: stageShape.isRequired, variant: PropTypes.string };
CompetitionStages.propTypes = { stages: PropTypes.arrayOf(stageShape).isRequired, variant: PropTypes.string };

export default CompetitionStages;
