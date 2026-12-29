import { useState } from "react";
import { useTranslation } from "react-i18next";
import CrudPanel from "../../locations/components/CrudPanel";
import {
  useTeams,
  useFeaturedTeams,
  useCreateFeaturedTeam,
  useUpdateFeaturedTeam,
  useDeleteFeaturedTeam,
} from "../hooks/useTeams";
import { useConfederations } from "../../governance/hooks/useGovernance";
import Icon from "../../../components/atoms/Icon";

const GEO = ["platform:configure", "editorial:access"];
const LIMIT = 15;

/**
 * Panel admin de equipos destacados (CRUD real). Al crear se elige equipo +
 * confederación + fechas; al editar el backend solo admite cambiar el motivo, la
 * fecha de fin y el estado (UpdateFeaturedTeamInput), así que onUpdate recorta
 * el input a esos campos.
 */
const FeaturedTeamsAdmin = () => {
  const { t } = useTranslation();
  const [page, setPage] = useState(1);
  const featured = useFeaturedTeams({ page, limit: LIMIT });
  const teams = useTeams({ page: 1, limit: 300 });
  const confederations = useConfederations({ page: 1, limit: 300 });
  const create = useCreateFeaturedTeam();
  const update = useUpdateFeaturedTeam();
  const remove = useDeleteFeaturedTeam();

  const teamOptions = (teams.data?.items ?? []).map((tm) => ({ value: tm.id, label: tm.name }));
  const confederationOptions = (confederations.data?.items ?? []).map((c) => ({ value: c.id, label: c.name }));
  const teamName = (id) => teams.data?.items?.find((tm) => tm.id === id)?.name ?? id ?? "—";

  return (
    <CrudPanel
      id="featuredTeams"
      title={t("sections.featuredTeams")}
      icon="star"
      permission={GEO}
      createLabel={t("actions.addFeaturedTeam", "Feature a team")}
      empty="No featured teams yet — add one above."
      rows={featured.data?.items ?? []}
      loading={featured.isLoading}
      loadError={featured.isError ? featured.error?.message : undefined}
      page={page}
      totalPages={featured.data?.meta?.totalPages ?? 1}
      onPageChange={setPage}
      busy={create.isPending || update.isPending || remove.isPending}
      fields={[
        { name: "teamId", label: "Team", type: "select", required: true, options: teamOptions, placeholder: "Select a team" },
        { name: "confederationId", label: "Confederation", type: "select", required: true, options: confederationOptions, placeholder: "Select a confederation" },
        { name: "featuredReason", label: "Reason", placeholder: "e.g. Champions of the season" },
        { name: "startDate", label: "Start date", type: "date" },
        { name: "endDate", label: "End date", type: "date" },
        { name: "isActive", label: "Active", type: "boolean", placeholder: "Active?" },
      ]}
      columns={[
        { key: "team", label: "Team", render: (r) => teamName(r.teamId) },
        { key: "featuredReason", label: "Reason", render: (r) => r.featuredReason ?? "—" },
        { key: "isActive", label: "Active", align: "center", render: (r) => (r.isActive ? <Icon name="check" size={14} /> : "—") },
      ]}
      toFormValues={(row) => ({
        teamId: row.teamId ?? "",
        confederationId: row.confederationId ?? "",
        featuredReason: row.featuredReason ?? "",
        startDate: row.startDate ? String(row.startDate).slice(0, 10) : "",
        endDate: row.endDate ? String(row.endDate).slice(0, 10) : "",
        isActive: row.isActive ?? false,
      })}
      onCreate={(values) => create.mutateAsync(values)}
      onUpdate={(id, values) =>
        update.mutateAsync({
          id,
          input: {
            featuredReason: values.featuredReason,
            endDate: values.endDate,
            isActive: values.isActive,
          },
        })
      }
      onDelete={(id) => remove.mutateAsync(id)}
    />
  );
};

export default FeaturedTeamsAdmin;
