import { useState } from "react";
import { useTranslation } from "react-i18next";
import CrudPanel from "../../locations/components/CrudPanel";
import {
  useAssociations,
  useConfederations,
  useCreateAssociation,
  useUpdateAssociation,
  useDeleteAssociation,
} from "../hooks/useGovernance";

const GEO = "platform:configure";
const LIMIT = 15;

/**
 * Panel admin de asociaciones (CRUD real). El selector de confederación se
 * alimenta de `useConfederations`. Todos los campos son legibles (name, code,
 * confederation.id), así que soporta edición completa.
 */
const AssociationsAdmin = () => {
  const { t } = useTranslation();
  const [page, setPage] = useState(1);
  const associations = useAssociations({ page, limit: LIMIT });
  const confederations = useConfederations({ page: 1, limit: 300 });
  const create = useCreateAssociation();
  const update = useUpdateAssociation();
  const remove = useDeleteAssociation();

  const confederationOptions = (confederations.data?.items ?? []).map((c) => ({ value: c.id, label: c.name }));

  return (
    <CrudPanel
      id="associations"
      title={t("sections.associations")}
      icon="handshake"
      permission={GEO}
      createLabel={t("actions.addAssociation")}
      empty="No associations yet — add one above."
      rows={associations.data?.items ?? []}
      loading={associations.isLoading}
      loadError={associations.isError ? associations.error?.message : undefined}
      page={page}
      totalPages={associations.data?.meta?.totalPages ?? 1}
      onPageChange={setPage}
      busy={create.isPending || update.isPending || remove.isPending}
      fields={[
        { name: "name", label: "Association", required: true, placeholder: "e.g. West African Football Union" },
        { name: "code", label: "Code", required: true, placeholder: "e.g. WAFU" },
        { name: "confederationId", label: "Confederation", type: "select", required: true, options: confederationOptions, placeholder: "Select a confederation" },
      ]}
      columns={[
        { key: "name", label: "Association" },
        { key: "code", label: "Code", align: "center" },
        { key: "confederation", label: "Confederation", render: (r) => r.confederation?.name ?? "—" },
      ]}
      toFormValues={(row) => ({ name: row.name, code: row.code, confederationId: row.confederation?.id ?? "" })}
      onCreate={(values) => create.mutateAsync(values)}
      onUpdate={(id, values) => update.mutateAsync({ id, input: values })}
      onDelete={(id) => remove.mutateAsync(id)}
    />
  );
};

export default AssociationsAdmin;
