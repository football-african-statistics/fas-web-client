import { useState } from "react";
import { useTranslation } from "react-i18next";
import CrudPanel from "../../locations/components/CrudPanel";
import { useReferees, useCreateReferee, useUpdateReferee, useDeleteReferee } from "../hooks/useOfficials";
import { useFederations } from "../../governance/hooks/useGovernance";
import Icon from "../../../components/atoms/Icon";

const GEO = ["platform:configure", "editorial:access"];
const LIMIT = 15;

/**
 * Panel admin de árbitros (CRUD real contra la API). El selector de federación
 * se alimenta de `useFederations`. Las escrituras requieren token SUPER_ADMIN.
 */
const RefereesAdmin = () => {
  const { t } = useTranslation();
  const [page, setPage] = useState(1);
  const referees = useReferees({ page, limit: LIMIT });
  const federations = useFederations({ page: 1, limit: 300 });
  const create = useCreateReferee();
  const update = useUpdateReferee();
  const remove = useDeleteReferee();

  const federationOptions = (federations.data?.items ?? []).map((f) => ({ value: f.id, label: f.name }));
  const federationName = (id) => federations.data?.items?.find((f) => f.id === id)?.name ?? "—";

  return (
    <CrudPanel
      id="referees"
      title={t("sections.referees")}
      icon="square"
      permission={GEO}
      createLabel={t("actions.addReferee", "Add referee")}
      empty="No referees yet — add one above."
      rows={referees.data?.items ?? []}
      loading={referees.isLoading}
      loadError={referees.isError ? referees.error?.message : undefined}
      page={page}
      totalPages={referees.data?.meta?.totalPages ?? 1}
      onPageChange={setPage}
      busy={create.isPending || update.isPending || remove.isPending}
      fields={[
        { name: "firstName", label: "First name", required: true, placeholder: "e.g. Bakary" },
        { name: "lastName", label: "Last name", required: true, placeholder: "e.g. Gassama" },
        { name: "federationId", label: "Federation", type: "select", required: true, options: federationOptions, placeholder: "Select a federation" },
        { name: "dateOfBirth", label: "Date of birth", type: "date", required: true },
        { name: "nationality", label: "Nationality", required: true, placeholder: "e.g. Gambia" },
        { name: "city", label: "City", required: true, placeholder: "e.g. Banjul" },
        { name: "badgeType", label: "Badge type", required: true, placeholder: "e.g. FIFA" },
        { name: "isFifaBadge", label: "FIFA badge", type: "boolean", placeholder: "FIFA badge?" },
        { name: "refereeDivision", label: "Division", type: "number", placeholder: "e.g. 1" },
      ]}
      columns={[
        { key: "name", label: "Referee", render: (r) => `${r.firstName} ${r.lastName}` },
        { key: "nationality", label: "Nationality" },
        { key: "federation", label: "Federation", render: (r) => federationName(r.federationId) },
        { key: "badgeType", label: "Badge", align: "center" },
        { key: "isFifaBadge", label: "FIFA", align: "center", render: (r) => (r.isFifaBadge ? <Icon name="check" size={14} /> : "—") },
      ]}
      toFormValues={(row) => ({
        firstName: row.firstName,
        lastName: row.lastName,
        federationId: row.federationId ?? "",
        dateOfBirth: row.dateOfBirth ? String(row.dateOfBirth).slice(0, 10) : "",
        nationality: row.nationality,
        city: row.city,
        badgeType: row.badgeType,
        isFifaBadge: row.isFifaBadge ?? false,
        refereeDivision: row.refereeDivision ?? "",
      })}
      onCreate={(values) => create.mutateAsync(values)}
      onUpdate={(id, values) => update.mutateAsync({ id, input: values })}
      onDelete={(id) => remove.mutateAsync(id)}
    />
  );
};

export default RefereesAdmin;
