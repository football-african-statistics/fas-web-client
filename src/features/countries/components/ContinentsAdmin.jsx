import { useState } from "react";
import { useTranslation } from "react-i18next";
import CrudPanel from "../../locations/components/CrudPanel";
import {
  useContinents,
  useCreateContinent,
  useUpdateContinent,
  useDeleteContinent,
} from "../hooks/useCountries";

const GEO = ["platform:configure", "editorial:access"];
const GLOBAL = ["platform:configure", "editorial:global"];
const LIMIT = 15;

/**
 * Panel admin de continentes (CRUD real). Campos name + code, ambos legibles,
 * así que soporta edición completa. Las escrituras requieren token SUPER_ADMIN.
 */
const ContinentsAdmin = () => {
  const { t } = useTranslation();
  const [page, setPage] = useState(1);
  const continents = useContinents({ page, limit: LIMIT });
  const create = useCreateContinent();
  const update = useUpdateContinent();
  const remove = useDeleteContinent();

  return (
    <CrudPanel
      id="continents"
      title={t("sections.continents")}
      icon="map"
      permission={GEO}
      createPermission={GLOBAL}
      editPermission={GLOBAL}
      deletePermission={GLOBAL}
      createLabel={t("actions.addContinent")}
      empty="No continents yet — add one above."
      rows={continents.data?.items ?? []}
      loading={continents.isLoading}
      loadError={continents.isError ? continents.error?.message : undefined}
      page={page}
      totalPages={continents.data?.meta?.totalPages ?? 1}
      onPageChange={setPage}
      busy={create.isPending || update.isPending || remove.isPending}
      fields={[
        { name: "name", label: "Continent", required: true, placeholder: "e.g. Africa" },
        { name: "code", label: "Code", required: true, placeholder: "e.g. AF" },
      ]}
      columns={[
        { key: "name", label: "Continent" },
        { key: "code", label: "Code", align: "center" },
        { key: "slug", label: "Slug", render: (r) => <span className="mn">{r.slug}</span> },
      ]}
      toFormValues={(row) => ({ name: row.name, code: row.code })}
      onCreate={(values) => create.mutateAsync(values)}
      onUpdate={(id, values) => update.mutateAsync({ id, input: values })}
      onDelete={(id) => remove.mutateAsync(id)}
    />
  );
};

export default ContinentsAdmin;
