import { useState } from "react";
import { useTranslation } from "react-i18next";
import CrudPanel from "../../locations/components/CrudPanel";
import { useSeasons, useCreateSeason, useUpdateSeason, useDeleteSeason } from "../hooks/useCompetitions";
import { toDateInput } from "../../../lib/dateTime";
import Icon from "../../../components/atoms/Icon";

const GEO = ["platform:configure", "editorial:access"];
const GLOBAL = ["platform:configure", "editorial:global"];
const LIMIT = 15;

/**
 * Panel admin de temporadas (CRUD real contra la API). Las fechas del formulario
 * ("YYYY-MM-DD") se convierten a DateTime ISO en competitionsApi. Las escrituras
 * requieren token SUPER_ADMIN; si no lo hay, el backend devuelve "Unauthorized"
 * y CrudPanel lo muestra.
 */
const SeasonsAdmin = () => {
  const { t } = useTranslation();
  const [page, setPage] = useState(1);
  const seasons = useSeasons({ page, limit: LIMIT });
  const create = useCreateSeason();
  const update = useUpdateSeason();
  const remove = useDeleteSeason();

  return (
    <CrudPanel
      id="seasons"
      title={t("sections.seasons")}
      icon="calendar"
      permission={GEO}
      createPermission={GLOBAL}
      editPermission={GLOBAL}
      deletePermission={GLOBAL}
      createLabel={t("actions.addSeason", "Add season")}
      empty="No seasons yet — add one above."
      rows={seasons.data?.items ?? []}
      loading={seasons.isLoading}
      loadError={seasons.isError ? seasons.error?.message : undefined}
      page={page}
      totalPages={seasons.data?.meta?.totalPages ?? 1}
      onPageChange={setPage}
      busy={create.isPending || update.isPending || remove.isPending}
      fields={[
        { name: "name", label: "Season", required: true, placeholder: "e.g. 2025/26" },
        { name: "code", label: "Code", required: true, placeholder: "e.g. 2025-26" },
        { name: "startDate", label: "Start date", type: "date", required: true },
        { name: "endDate", label: "End date", type: "date", required: true },
        { name: "isActive", label: "Active", type: "boolean", placeholder: "Is it the active season?" },
      ]}
      columns={[
        { key: "name", label: "Season" },
        { key: "code", label: "Code" },
        { key: "dates", label: "Dates", render: (r) => `${toDateInput(r.startDate)} → ${toDateInput(r.endDate)}` },
        { key: "isActive", label: "Active", align: "center", render: (r) => (r.isActive ? <Icon name="check" size={14} /> : "—") },
      ]}
      toFormValues={(row) => ({
        name: row.name,
        code: row.code,
        startDate: toDateInput(row.startDate),
        endDate: toDateInput(row.endDate),
        isActive: row.isActive ?? false,
      })}
      onCreate={(values) => create.mutateAsync(values)}
      onUpdate={(id, values) => update.mutateAsync({ id, input: values })}
      onDelete={(id) => remove.mutateAsync(id)}
    />
  );
};

export default SeasonsAdmin;
