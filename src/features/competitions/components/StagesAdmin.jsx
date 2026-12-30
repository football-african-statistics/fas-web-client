import Icon from "../../../components/atoms/Icon";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import CrudPanel from "../../locations/components/CrudPanel";
import {
  useStages,
  useCreateStage,
  useUpdateStage,
  useDeleteStage,
  useCompetitions,
} from "../hooks/useCompetitions";

const GEO = ["platform:configure", "editorial:access"];
const LIMIT = 15;

/** Tipos de fase admitidos por el backend (StageType.stageType). */
const STAGE_TYPES = [
  { value: "ROUND_ROBIN", label: "Round robin (league table)" },
  { value: "GROUP", label: "Group" },
  { value: "KNOCKOUT", label: "Knockout" },
];

/**
 * Panel admin de fases de competición (CRUD real contra la API). El selector de
 * competición se alimenta de `useCompetitions`. `promotionSpots` /
 * `relegationSpots` marcan las zonas de ascenso y descenso de la tabla.
 */
const StagesAdmin = () => {
  const { t } = useTranslation();
  const [page, setPage] = useState(1);
  const stages = useStages({ page, limit: LIMIT });
  const competitions = useCompetitions({ page: 1, limit: 300 });
  const create = useCreateStage();
  const update = useUpdateStage();
  const remove = useDeleteStage();

  const competitionOptions = (competitions.data?.items ?? []).map((c) => ({ value: c.id, label: c.name }));
  const competitionName = (id) => competitions.data?.items?.find((c) => c.id === id)?.name ?? "—";

  return (
    <CrudPanel
      id="stages"
      title={t("sections.stages")}
      icon="list-ordered"
      permission={GEO}
      createLabel={t("actions.addStage", "Add stage")}
      empty="No stages yet — add one above."
      rows={stages.data?.items ?? []}
      loading={stages.isLoading}
      loadError={stages.isError ? stages.error?.message : undefined}
      page={page}
      totalPages={stages.data?.meta?.totalPages ?? 1}
      onPageChange={setPage}
      busy={create.isPending || update.isPending || remove.isPending}
      fields={[
        { name: "name", label: "Stage", required: true, placeholder: "e.g. Regular season" },
        { name: "competitionId", label: "Competition", type: "select", required: true, options: competitionOptions, placeholder: "Select a competition" },
        { name: "stageType", label: "Type", type: "select", required: true, options: STAGE_TYPES, placeholder: "Select a type" },
        { name: "sortOrder", label: "Order", type: "number", placeholder: "e.g. 1" },
        { name: "promotionSpots", label: "Promotion spots", type: "number", placeholder: "e.g. 2" },
        { name: "relegationSpots", label: "Relegation spots", type: "number", placeholder: "e.g. 2" },
        { name: "isActive", label: "Active", type: "boolean", placeholder: "Is it active?" },
      ]}
      columns={[
        { key: "name", label: "Stage" },
        { key: "competition", label: "Competition", render: (r) => competitionName(r.competitionId) },
        { key: "stageType", label: "Type", align: "center" },
        { key: "sortOrder", label: "Order", align: "center" },
        { key: "zones", label: "↑ / ↓", align: "center", render: (r) => `${r.promotionSpots ?? 0} / ${r.relegationSpots ?? 0}` },
        { key: "isActive", label: "Active", align: "center", render: (r) => (r.isActive ? <Icon name="check" size={14} /> : "—") },
      ]}
      toFormValues={(row) => ({
        name: row.name,
        competitionId: row.competitionId ?? "",
        stageType: row.stageType ?? "",
        sortOrder: row.sortOrder ?? "",
        promotionSpots: row.promotionSpots ?? "",
        relegationSpots: row.relegationSpots ?? "",
        isActive: row.isActive ?? false,
      })}
      onCreate={(values) => create.mutateAsync(values)}
      onUpdate={(id, values) => update.mutateAsync({ id, input: values })}
      onDelete={(id) => remove.mutateAsync(id)}
    />
  );
};

export default StagesAdmin;
