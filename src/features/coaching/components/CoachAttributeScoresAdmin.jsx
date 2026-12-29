import Icon from "../../../components/atoms/Icon";
import { useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import CrudPanel from "../../locations/components/CrudPanel";
import {
  useCoaches,
  useTacticalAttributes,
  useAttributeScores,
  useCreateAttributeScore,
  useUpdateAttributeScore,
  useDeleteAttributeScore,
} from "../hooks/useCoaching";

const GEO = ["platform:configure", "editorial:access"];
const GLOBAL = ["platform:configure", "editorial:global"];
const LIMIT = 15;

/**
 * Panel admin de puntuaciones de atributos de entrenador (CRUD real). Cruza un
 * entrenador (`useCoaches`) con un atributo del catálogo (`useTacticalAttributes`).
 * Al editar el backend solo admite `scoreValue` e `isCurrent`
 * (UpdateCoachAttributeScoreInput), así que onUpdate recorta el input.
 * Las escrituras requieren token SUPER_ADMIN.
 */
const CoachAttributeScoresAdmin = () => {
  const { t } = useTranslation();
  const [page, setPage] = useState(1);
  const scores = useAttributeScores({ page, limit: LIMIT });
  const coaches = useCoaches({ page: 1, limit: 300 });
  const attributes = useTacticalAttributes({ page: 1, limit: 300 });
  const create = useCreateAttributeScore();
  const update = useUpdateAttributeScore();
  const remove = useDeleteAttributeScore();

  const coachOptions = (coaches.data?.items ?? []).map((c) => ({ value: c.id, label: `${c.firstName} ${c.lastName}` }));
  const attributeOptions = (attributes.data?.items ?? []).map((a) => ({ value: a.id, label: a.displayName }));
  const coachName = (id) => {
    const c = coaches.data?.items?.find((x) => x.id === id);
    return c ? `${c.firstName} ${c.lastName}` : id ?? "—";
  };
  const attributeName = (id) => attributes.data?.items?.find((a) => a.id === id)?.displayName ?? id ?? "—";

  return (
    <CrudPanel
      id="coachScores"
      title={t("sections.coachScores")}
      icon="bar-chart-3"
      permission={GEO}
      createPermission={GLOBAL}
      createLabel={t("actions.addCoachScore", "Add rating")}
      empty="No ratings yet — add one above."
      rows={scores.data?.items ?? []}
      loading={scores.isLoading}
      loadError={scores.isError ? scores.error?.message : undefined}
      page={page}
      totalPages={scores.data?.meta?.totalPages ?? 1}
      onPageChange={setPage}
      busy={create.isPending || update.isPending || remove.isPending}
      fields={[
        { name: "coachId", label: "Coach", type: "select", required: true, options: coachOptions, placeholder: "Select a coach" },
        { name: "attributeId", label: "Attribute", type: "select", required: true, options: attributeOptions, placeholder: "Select an attribute" },
        { name: "scoreValue", label: "Score", type: "number", required: true, placeholder: "0–100" },
        { name: "evaluationDate", label: "Evaluation date", type: "date" },
        { name: "isCurrent", label: "Current", type: "boolean", placeholder: "Current rating?" },
      ]}
      columns={[
        { key: "coach", label: "Coach", render: (r) => coachName(r.coachId) },
        { key: "attribute", label: "Attribute", render: (r) => attributeName(r.attributeId) },
        { key: "scoreValue", label: "Score", align: "center" },
        { key: "isCurrent", label: "Current", align: "center", render: (r) => (r.isCurrent ? <Icon name="check" size={14} /> : "—") },
        { key: "view", label: "", align: "right", render: (r) => <Link to={`/coach-scores/${r.id}`} className="blue" style={{ fontSize: 12 }}>View</Link> },
      ]}
      toFormValues={(row) => ({
        coachId: row.coachId ?? "",
        attributeId: row.attributeId ?? "",
        scoreValue: row.scoreValue ?? "",
        evaluationDate: row.evaluationDate ? String(row.evaluationDate).slice(0, 10) : "",
        isCurrent: row.isCurrent ?? false,
      })}
      onCreate={(values) => create.mutateAsync(values)}
      onUpdate={(id, values) =>
        // Solo scoreValue e isCurrent son editables (UpdateCoachAttributeScoreInput).
        update.mutateAsync({ id, input: { scoreValue: values.scoreValue, isCurrent: values.isCurrent } })
      }
      onDelete={(id) => remove.mutateAsync(id)}
    />
  );
};

export default CoachAttributeScoresAdmin;
