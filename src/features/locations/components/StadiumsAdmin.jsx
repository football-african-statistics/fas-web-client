import { useState } from "react";
import { useTranslation } from "react-i18next";
import CrudPanel from "./CrudPanel";
import { useStadiums, useCreateStadium, useUpdateStadium, useDeleteStadium, useCities } from "../hooks/useLocations";

const GEO = ["platform:configure", "editorial:access"];
const LIMIT = 15;

/**
 * Panel admin de estadios (CRUD real contra la API). El selector de ciudad se
 * alimenta de `useCities`. Las escrituras requieren token SUPER_ADMIN; si no lo
 * hay, el backend devuelve "Unauthorized" y CrudPanel lo muestra.
 */
const StadiumsAdmin = () => {
  const { t } = useTranslation();
  const [page, setPage] = useState(1);
  const stadiums = useStadiums({ page, limit: LIMIT });
  const cities = useCities({ page: 1, limit: 300 });
  const createStadium = useCreateStadium();
  const updateStadium = useUpdateStadium();
  const deleteStadium = useDeleteStadium();

  const cityOptions = (cities.data?.items ?? []).map((c) => ({ value: c.id, label: c.name }));

  return (
    <CrudPanel
      id="stadiums"
      title={t("sections.stadiums")}
      icon="building-2"
      permission={GEO}
      createLabel={t("actions.addStadium")}
      empty="No stadiums yet — add one above."
      rows={stadiums.data?.items ?? []}
      loading={stadiums.isLoading}
      loadError={stadiums.isError ? stadiums.error?.message : undefined}
      page={page}
      totalPages={stadiums.data?.meta?.totalPages ?? 1}
      onPageChange={setPage}
      busy={createStadium.isPending || updateStadium.isPending || deleteStadium.isPending}
      fields={[
        { name: "name", label: "Stadium", required: true, placeholder: "e.g. Japoma Stadium" },
        { name: "cityId", label: "City", type: "select", required: true, options: cityOptions, placeholder: "Select a city" },
        { name: "capacity", label: "Capacity", type: "number", placeholder: "e.g. 50000" },
      ]}
      columns={[
        { key: "name", label: "Stadium" },
        { key: "city", label: "City", render: (r) => r.city?.name ?? "—" },
        { key: "capacity", label: "Capacity", align: "center", render: (r) => (r.capacity != null ? r.capacity.toLocaleString() : "—") },
        { key: "slug", label: "Slug", render: (r) => <span className="mn">{r.slug}</span> },
      ]}
      toFormValues={(row) => ({ name: row.name, cityId: row.city?.id ?? "", capacity: row.capacity ?? "" })}
      onCreate={(values) => createStadium.mutateAsync(values)}
      onUpdate={(id, values) => updateStadium.mutateAsync({ id, input: values })}
      onDelete={(id) => deleteStadium.mutateAsync(id)}
    />
  );
};

export default StadiumsAdmin;
