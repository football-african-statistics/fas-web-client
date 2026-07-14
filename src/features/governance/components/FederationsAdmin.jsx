import { useState } from "react";
import { useTranslation } from "react-i18next";
import CrudPanel from "../../locations/components/CrudPanel";
import {
  useFederations,
  useConfederations,
  useAssociations,
  useCreateFederation,
  useUpdateFederation,
  useDeleteFederation,
} from "../hooks/useGovernance";
import { useCountries } from "../../countries/hooks/useCountries";

const GEO = "platform:configure";
const LIMIT = 15;

/**
 * Panel admin de federaciones. Alta + borrado (sin edición): el `FederationType`
 * de lectura solo expone id/name/countryCode/confederation, así que la API no
 * permite releer `code`, `associationId` ni `countryId` para prellenar un
 * formulario de edición fiel. La creación exige los cinco campos.
 * Los selectores se alimentan de confederaciones, asociaciones y países.
 */
const FederationsAdmin = () => {
  const { t } = useTranslation();
  const [page, setPage] = useState(1);
  const federations = useFederations({ page, limit: LIMIT });
  const confederations = useConfederations({ page: 1, limit: 300 });
  const associations = useAssociations({ page: 1, limit: 300 });
  const countries = useCountries({ page: 1, limit: 300 });
  const create = useCreateFederation();
  const update = useUpdateFederation();
  const remove = useDeleteFederation();

  const confederationOptions = (confederations.data?.items ?? []).map((c) => ({ value: c.id, label: c.name }));
  const associationOptions = (associations.data?.items ?? []).map((a) => ({ value: a.id, label: a.name }));
  const countryOptions = (countries.data?.items ?? []).map((c) => ({ value: c.id, label: c.name }));

  return (
    <CrudPanel
      id="federations"
      title={t("sections.federations")}
      icon="🏅"
      permission={GEO}
      editable={false}
      createLabel={t("actions.addFederation")}
      empty="No federations yet — add one above."
      rows={federations.data?.items ?? []}
      loading={federations.isLoading}
      loadError={federations.isError ? federations.error?.message : undefined}
      page={page}
      totalPages={federations.data?.meta?.totalPages ?? 1}
      onPageChange={setPage}
      busy={create.isPending || update.isPending || remove.isPending}
      fields={[
        { name: "name", label: "Federation", required: true, placeholder: "e.g. Fédération Camerounaise de Football" },
        { name: "code", label: "Code", required: true, placeholder: "e.g. FECAFOOT" },
        { name: "confederationId", label: "Confederation", type: "select", required: true, options: confederationOptions, placeholder: "Select a confederation" },
        { name: "associationId", label: "Association", type: "select", required: true, options: associationOptions, placeholder: "Select an association" },
        { name: "countryId", label: "Country", type: "select", required: true, options: countryOptions, placeholder: "Select a country" },
      ]}
      columns={[
        { key: "name", label: "Federation" },
        { key: "countryCode", label: "Country", align: "center" },
        { key: "confederation", label: "Confederation", render: (r) => r.confederation?.name ?? "—" },
      ]}
      toFormValues={(row) => ({ name: row.name })}
      onCreate={(values) => create.mutateAsync(values)}
      onUpdate={(id, values) => update.mutateAsync({ id, input: values })}
      onDelete={(id) => remove.mutateAsync(id)}
    />
  );
};

export default FederationsAdmin;
