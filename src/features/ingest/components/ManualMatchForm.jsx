import { useDispatch } from "react-redux";
import EntityForm from "../../dashboard/components/EntityForm";
import { Card, CardBody, CardHead } from "../../../components/atoms/Card";
import { useAuth } from "../../auth/hooks/useAuth";
import { addMatch } from "../../../app/slices/dataSlice";

/**
 * FAS-013 — Carga manual de resultados de partidos. Registra el partido en el
 * store mock (dataSlice.matches) junto con el editor que lo ingresó. Cuando el
 * backend de ingesta exista, sustituir el dispatch por la mutación real.
 */
const ManualMatchForm = () => {
  const dispatch = useDispatch();
  const { user } = useAuth();

  return (
    <Card>
      <CardHead title="✍️ Manual match entry" />
      <CardBody>
        <EntityForm
          submitLabel="Save match"
          onSubmit={(v) => dispatch(addMatch({ ...v, editor: user?.email }))}
          fields={[
            { name: "league", label: "League", required: true, placeholder: "e.g. Egyptian Premier League" },
            { name: "date", label: "Date", required: true, placeholder: "2026-05-20" },
            { name: "home", label: "Home team", required: true, placeholder: "Home" },
            { name: "away", label: "Away team", required: true, placeholder: "Away" },
            { name: "homeGoals", label: "Home goals", type: "number", placeholder: "0" },
            { name: "awayGoals", label: "Away goals", type: "number", placeholder: "0" },
            { name: "scorers", label: "Scorers", placeholder: "Name 12', 44'; ..." },
          ]}
        />
      </CardBody>
    </Card>
  );
};

export default ManualMatchForm;
