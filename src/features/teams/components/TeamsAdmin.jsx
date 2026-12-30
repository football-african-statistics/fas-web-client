import { useState } from "react";
import { useTranslation } from "react-i18next";
import CrudPanel from "../../locations/components/CrudPanel";
import { useTeams, useCreateTeam, useUpdateTeam, useDeleteTeam } from "../hooks/useTeams";
import { useFederations } from "../../governance/hooks/useGovernance";
import Icon from "../../../components/atoms/Icon";

const GEO = ["platform:configure", "editorial:access"];
const GLOBAL = ["platform:configure", "editorial:global"];
const LIMIT = 15;

/**
 * Panel admin de equipos (CRUD real contra la API). El selector de federación se
 * alimenta de `useFederations`. Las escrituras requieren token SUPER_ADMIN; si
 * no lo hay, el backend devuelve "Unauthorized" y CrudPanel lo muestra.
 */
const TeamsAdmin = () => {
  const { t } = useTranslation();
  const [page, setPage] = useState(1);
  const teams = useTeams({ page, limit: LIMIT });
  const federations = useFederations({ page: 1, limit: 300 });
  const create = useCreateTeam();
  const update = useUpdateTeam();
  const remove = useDeleteTeam();

  const federationOptions = (federations.data?.items ?? []).map((f) => ({ value: f.id, label: f.name }));
  const federationName = (id) => federations.data?.items?.find((f) => f.id === id)?.name ?? "—";

  return (
    <CrudPanel
      id="teams"
      title={t("sections.teams")}
      icon="shield"
      permission={GEO}
      createPermission={GLOBAL}
      createLabel={t("actions.addTeam", "Add team")}
      empty="No teams yet — add one above."
      rows={teams.data?.items ?? []}
      loading={teams.isLoading}
      loadError={teams.isError ? teams.error?.message : undefined}
      page={page}
      totalPages={teams.data?.meta?.totalPages ?? 1}
      onPageChange={setPage}
      busy={create.isPending || update.isPending || remove.isPending}
      fields={[
        { name: "name", label: "Team", required: true, placeholder: "e.g. Wydad AC" },
        { name: "federationId", label: "Federation", type: "select", required: true, options: federationOptions, placeholder: "Select a federation" },
        { name: "teamGender", label: "Gender", type: "select", placeholder: "Select gender", options: [
          { value: "MASCULINE", label: "Masculine" },
          { value: "FEMININE", label: "Feminine" },
        ] },
        { name: "isNationalTeam", label: "National team", type: "boolean", placeholder: "Is it a national team?" },
        { name: "logoUrl", label: "Logo URL", placeholder: "https://…" },
      ]}
      columns={[
        { key: "name", label: "Team" },
        { key: "federation", label: "Federation", render: (r) => federationName(r.federationId) },
        { key: "teamGender", label: "Gender", align: "center" },
        { key: "isNationalTeam", label: "National", align: "center", render: (r) => (r.isNationalTeam ? <Icon name="check" size={14} /> : "—") },
      ]}
      toFormValues={(row) => ({
        name: row.name,
        federationId: row.federationId ?? "",
        teamGender: row.teamGender ?? "",
        isNationalTeam: row.isNationalTeam ?? false,
        logoUrl: row.logoUrl ?? "",
      })}
      onCreate={(values) => create.mutateAsync(values)}
      onUpdate={(id, values) => update.mutateAsync({ id, input: values })}
      onDelete={(id) => remove.mutateAsync(id)}
    />
  );
};

export default TeamsAdmin;
