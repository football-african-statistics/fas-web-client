import Icon from "../../../components/atoms/Icon";
import { useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import CrudPanel from "../../locations/components/CrudPanel";
import {
  useTacticalAttributes,
  useCreateTacticalAttribute,
  useUpdateTacticalAttribute,
  useDeleteTacticalAttribute,
} from "../hooks/useCoaching";

const GEO = ["platform:configure", "editorial:access"];
const GLOBAL = ["platform:configure", "editorial:global"];
const LIMIT = 15;

/**
 * Panel admin del catálogo de atributos tácticos de entrenador (CRUD real). Es
 * un catálogo global (code + displayName + description) al que luego apuntan las
 * puntuaciones. Las escrituras requieren token SUPER_ADMIN.
 */
const CoachTacticalAttributesAdmin = () => {
  const { t } = useTranslation();
  const [page, setPage] = useState(1);
  const attributes = useTacticalAttributes({ page, limit: LIMIT });
  const create = useCreateTacticalAttribute();
  const update = useUpdateTacticalAttribute();
  const remove = useDeleteTacticalAttribute();

  return (
    <CrudPanel
      id="tacticalAttributes"
      title={t("sections.tacticalAttributes")}
      icon="target"
      permission={GEO}
      createPermission={GLOBAL}
      editPermission={GLOBAL}
      deletePermission={GLOBAL}
      createLabel={t("actions.addTacticalAttribute", "Add attribute")}
      empty="No tactical attributes yet — add one above."
      rows={attributes.data?.items ?? []}
      loading={attributes.isLoading}
      loadError={attributes.isError ? attributes.error?.message : undefined}
      page={page}
      totalPages={attributes.data?.meta?.totalPages ?? 1}
      onPageChange={setPage}
      busy={create.isPending || update.isPending || remove.isPending}
      fields={[
        { name: "code", label: "Code", required: true, placeholder: "e.g. PRESSING" },
        { name: "displayName", label: "Display name", required: true, placeholder: "e.g. High pressing" },
        { name: "description", label: "Description", placeholder: "Optional description" },
      ]}
      columns={[
        { key: "code", label: "Code", render: (r) => <span className="mn">{r.code}</span> },
        { key: "displayName", label: "Name" },
        { key: "isActive", label: "Active", align: "center", render: (r) => (r.isActive ? <Icon name="check" size={14} /> : "—") },
        { key: "view", label: "", align: "right", render: (r) => <Link to={`/tactical-attributes/${r.id}`} className="blue" style={{ fontSize: 12 }}>View</Link> },
      ]}
      toFormValues={(row) => ({
        code: row.code,
        displayName: row.displayName,
        description: row.description ?? "",
      })}
      onCreate={(values) => create.mutateAsync(values)}
      onUpdate={(id, values) => update.mutateAsync({ id, input: values })}
      onDelete={(id) => remove.mutateAsync(id)}
    />
  );
};

export default CoachTacticalAttributesAdmin;
