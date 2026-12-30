import Icon from "../../../components/atoms/Icon";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import CrudPanel from "../../locations/components/CrudPanel";
import {
  useCountries,
  useContinents,
  useCreateCountry,
  useUpdateCountry,
  useDeleteCountry,
} from "../hooks/useCountries";

const GEO = ["platform:configure", "editorial:access"];
const GLOBAL = ["platform:configure", "editorial:global"];
const LIMIT = 15;

/**
 * Panel admin de países (CRUD real). `cafMember` es un boolean obligatorio
 * (select Sí/No); el selector de continente se alimenta de `useContinents`.
 * Todos los campos son legibles, así que soporta edición completa. Las
 * escrituras requieren token SUPER_ADMIN.
 */
const CountriesAdmin = () => {
  const { t } = useTranslation();
  const [page, setPage] = useState(1);
  const countries = useCountries({ page, limit: LIMIT });
  const continents = useContinents({ page: 1, limit: 50 });
  const create = useCreateCountry();
  const update = useUpdateCountry();
  const remove = useDeleteCountry();

  const continentOptions = (continents.data?.items ?? []).map((c) => ({ value: c.id, label: c.name }));

  return (
    <CrudPanel
      id="geo-countries"
      title={t("sections.countries")}
      icon="globe"
      permission={GEO}
      createPermission={GLOBAL}
      deletePermission={GLOBAL}
      createLabel={t("actions.addCountry")}
      empty="No countries yet — add one above."
      rows={countries.data?.items ?? []}
      loading={countries.isLoading}
      loadError={countries.isError ? countries.error?.message : undefined}
      page={page}
      totalPages={countries.data?.meta?.totalPages ?? 1}
      onPageChange={setPage}
      busy={create.isPending || update.isPending || remove.isPending}
      fields={[
        { name: "name", label: "Country", required: true, placeholder: "e.g. Morocco" },
        { name: "isoCode", label: "ISO code", required: true, placeholder: "e.g. MA" },
        { name: "cafMember", label: "CAF member", type: "boolean", required: true, placeholder: "CAF member?" },
        { name: "continentId", label: "Continent", type: "select", required: true, options: continentOptions, placeholder: "Select a continent" },
      ]}
      columns={[
        { key: "name", label: "Country", render: (r) => <span>{r.flagUrl ? <img src={r.flagUrl} alt="" style={{ width: 18, height: 12, objectFit: "cover", marginRight: 6, verticalAlign: "middle" }} /> : null}{r.name}</span> },
        { key: "isoCode", label: "ISO", align: "center" },
        { key: "cafMember", label: "CAF", align: "center", render: (r) => (r.cafMember ? <Icon name="check" size={14} /> : "—") },
        { key: "continent", label: "Continent", render: (r) => r.continent?.name ?? "—" },
      ]}
      toFormValues={(row) => ({
        name: row.name,
        isoCode: row.isoCode,
        cafMember: String(row.cafMember),
        continentId: row.continent?.id ?? "",
      })}
      onCreate={(values) => create.mutateAsync(values)}
      onUpdate={(id, values) => update.mutateAsync({ id, input: values })}
      onDelete={(id) => remove.mutateAsync(id)}
    />
  );
};

export default CountriesAdmin;
