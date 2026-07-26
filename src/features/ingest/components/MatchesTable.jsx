import { useSelector, useDispatch } from "react-redux";
import EntityTable from "../../dashboard/components/EntityTable";
import { Card } from "../../../components/atoms/Card";
import Badge from "../../../components/atoms/Badge";
import { selectMatches, removeMatch } from "../../../app/slices/dataSlice";

/** Tabla de partidos ingresados (manual o importados). FAS-013/014/015. */
const MatchesTable = () => {
  const dispatch = useDispatch();
  const matches = useSelector(selectMatches);

  return (
    <Card style={{ overflowX: "auto" }}>
      <EntityTable
        rows={matches}
        onDelete={(r) => dispatch(removeMatch(r.id))}
        deletePermission="platform:configure"
        empty="No match records yet — add one manually or import a file."
        columns={[
          { key: "date", label: "Date", align: "center" },
          { key: "league", label: "League" },
          { key: "match", label: "Match", render: (r) => `${r.home} vs ${r.away}` },
          { key: "score", label: "Score", align: "center", render: (r) => <span className="mn">{r.homeGoals}-{r.awayGoals}</span> },
          { key: "source", label: "Source", align: "center", render: (r) => <Badge variant={r.source === "manual" ? "blue" : "gold"}>{r.source}</Badge> },
        ]}
      />
    </Card>
  );
};

export default MatchesTable;
