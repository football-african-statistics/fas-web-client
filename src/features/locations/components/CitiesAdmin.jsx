import { useState } from "react";
import { useTranslation } from "react-i18next";
import CrudPanel from "./CrudPanel";
import { useCities, useCreateCity, useUpdateCity, useDeleteCity } from "../hooks/useLocations";
import { useCountries } from "../../countries/hooks/useCountries";

const GEO = ["platform:configure", "editorial:access"];
const LIMIT = 15;

/**
 * Panel admin de ciudades (CRUD real contra la API). El selector de país se
 * alimenta de `useCountries`. Las escrituras requieren token SUPER_ADMIN; si no
 * lo hay, el backend devuelve "Unauthorized" y CrudPanel lo muestra.
 */
const CitiesAdmin = () => {
  const { t } = useTranslation();
  const [page, setPage] = useState(1);
  const cities = useCities({ page, limit: LIMIT });
  const countries = useCountries({ page: 1, limit: 300 });
  const createCity = useCreateCity();
  const updateCity = useUpdateCity();
  const deleteCity = useDeleteCity();

  const countryOptions = (countries.data?.items ?? []).map((c) => ({ value: c.id, label: c.name }));

  return (
    <CrudPanel
      id="cities"
      title={t("sections.cities")}
      icon="building"
      permission={GEO}
      createLabel={t("actions.addCity")}
      empty="No cities yet — add one above."
      rows={cities.data?.items ?? []}
      loading={cities.isLoading}
      loadError={cities.isError ? cities.error?.message : undefined}
      page={page}
      totalPages={cities.data?.meta?.totalPages ?? 1}
      onPageChange={setPage}
      busy={createCity.isPending || updateCity.isPending || deleteCity.isPending}
      fields={[
        { name: "name", label: "City", required: true, placeholder: "e.g. Douala" },
        { name: "countryId", label: "Country", type: "select", required: true, options: countryOptions, placeholder: "Select a country" },
      ]}
      columns={[
        { key: "name", label: "City" },
        { key: "country", label: "Country", render: (r) => r.country?.name ?? "—" },
        { key: "slug", label: "Slug", render: (r) => <span className="mn">{r.slug}</span> },
      ]}
      toFormValues={(row) => ({ name: row.name, countryId: row.country?.id ?? "" })}
      onCreate={(values) => createCity.mutateAsync(values)}
      onUpdate={(id, values) => updateCity.mutateAsync({ id, input: values })}
      onDelete={(id) => deleteCity.mutateAsync(id)}
    />
  );
};

export default CitiesAdmin;
