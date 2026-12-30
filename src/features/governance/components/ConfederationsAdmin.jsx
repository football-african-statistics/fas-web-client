import { useState } from "react";
import { useTranslation } from "react-i18next";
import CrudPanel from "../../locations/components/CrudPanel";
import {
  useConfederations,
  useCreateConfederation,
  useUpdateConfederation,
  useDeleteConfederation,
} from "../hooks/useGovernance";

const GEO = "platform:configure";
const LIMIT = 15;

/**
 * Panel admin de confederaciones (CRUD real). Campos simples (name, acronym),
 * ambos legibles, así que soporta edición completa. Las escrituras requieren
 * token SUPER_ADMIN.
 */
const ConfederationsAdmin = () => {
  const { t } = useTranslation();
  const [page, setPage] = useState(1);
  const confederations = useConfederations({ page, limit: LIMIT });
  const create = useCreateConfederation();
  const update = useUpdateConfederation();
  const remove = useDeleteConfederation();

  return (
    <CrudPanel
      id="confederations"
      title={t("sections.confederations")}
      icon="globe-2"
      permission={GEO}
      createLabel={t("actions.addConfederation")}
      empty="No confederations yet — add one above."
      rows={confederations.data?.items ?? []}
      loading={confederations.isLoading}
      loadError={confederations.isError ? confederations.error?.message : undefined}
      page={page}
      totalPages={confederations.data?.meta?.totalPages ?? 1}
      onPageChange={setPage}
      busy={create.isPending || update.isPending || remove.isPending}
      fields={[
        { name: "name", label: "Confederation", required: true, placeholder: "e.g. Confédération Africaine de Football" },
        { name: "acronym", label: "Acronym", required: true, placeholder: "e.g. CAF" },
      ]}
      columns={[
        { key: "name", label: "Confederation" },
        { key: "acronym", label: "Acronym", align: "center" },
      ]}
      toFormValues={(row) => ({ name: row.name, acronym: row.acronym })}
      onCreate={(values) => create.mutateAsync(values)}
      onUpdate={(id, values) => update.mutateAsync({ id, input: values })}
      onDelete={(id) => remove.mutateAsync(id)}
    />
  );
};

export default ConfederationsAdmin;
