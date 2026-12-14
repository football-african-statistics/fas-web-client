import { useState } from "react";
import { useTranslation } from "react-i18next";
import CrudPanel from "../../locations/components/CrudPanel";
import PlayersFilterBar from "./PlayersFilterBar";
import { usePlayers, useCreatePlayer, useUpdatePlayer, useDeletePlayer } from "../hooks/usePlayers";
import { useAllTeams } from "../../teams/hooks/useTeams";

const GEO = ["platform:configure", "editorial:access"];
const GLOBAL = ["platform:configure", "editorial:global"];
const LIMIT = 15;

/**
 * Panel admin de jugadores (CRUD real contra la API). El selector de equipo se
 * alimenta de `useTeams` y es opcional (agente libre si se deja vacío). Las
 * escrituras requieren token SUPER_ADMIN.
 */
const EMPTY_FILTERS = { name: "", teamId: "", nationality: "", position: "" };

const PlayersAdmin = () => {
  const { t } = useTranslation();
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const players = usePlayers({ page, limit: LIMIT, ...filters });
  // Catálogo completo (todas las páginas) para que el filtro de equipo no
  // se quede corto: hay cientos de equipos y una sola página no los cubre.
  const teams = useAllTeams();
  const create = useCreatePlayer();
  const update = useUpdatePlayer();
  const remove = useDeletePlayer();

  const onFiltersChange = (next) => {
    setFilters(next);
    setPage(1);
  };

  const teamOptions = (teams.data?.items ?? []).map((tm) => ({ value: tm.id, label: tm.name }));
  const teamName = (id) => (id ? teams.data?.items?.find((tm) => tm.id === id)?.name ?? id : "—");

  return (
    <CrudPanel
      id="players"
      title={t("sections.players")}
      icon="🏃"
      permission={GEO}
      createPermission={GLOBAL}
      toolbar={
        <PlayersFilterBar
          teams={teams.data?.items ?? []}
          filters={filters}
          onFiltersChange={onFiltersChange}
        />
      }
      createLabel={t("actions.addPlayer", "Add player")}
      empty="No players yet — add one above."
      rows={players.data?.items ?? []}
      loading={players.isLoading}
      loadError={players.isError ? players.error?.message : undefined}
      page={page}
      totalPages={players.data?.meta?.totalPages ?? 1}
      onPageChange={setPage}
      busy={create.isPending || update.isPending || remove.isPending}
      fields={[
        { name: "firstName", label: "First name", required: true, placeholder: "e.g. Youssef" },
        { name: "lastName", label: "Last name", required: true, placeholder: "e.g. En-Nesyri" },
        { name: "dateOfBirth", label: "Date of birth", type: "date", required: true },
        { name: "nationality", label: "Nationality", required: true, placeholder: "e.g. Morocco" },
        { name: "position", label: "Position", required: true, placeholder: "e.g. Forward" },
        { name: "teamId", label: "Team", type: "select", options: teamOptions, placeholder: "Free agent" },
        { name: "shirtNumber", label: "Shirt number", type: "number", placeholder: "e.g. 19" },
        { name: "heightCm", label: "Height (cm)", type: "number", placeholder: "e.g. 189" },
        { name: "weightKg", label: "Weight (kg)", type: "number", placeholder: "e.g. 79" },
        { name: "preferredFoot", label: "Preferred foot", placeholder: "e.g. RIGHT / LEFT" },
        { name: "email", label: "Email", type: "email", placeholder: "player@example.com" },
        { name: "phone", label: "Phone", type: "tel", placeholder: "+237…" },
        { name: "dataTier", label: "Data tier", placeholder: "e.g. BASIC" },
      ]}
      columns={[
        { key: "name", label: "Player", render: (r) => `${r.firstName} ${r.lastName}` },
        { key: "position", label: "Position", align: "center" },
        { key: "nationality", label: "Nationality" },
        { key: "team", label: "Team", render: (r) => teamName(r.teamId) },
        { key: "shirtNumber", label: "#", align: "center", render: (r) => r.shirtNumber ?? "—" },
      ]}
      toFormValues={(row) => ({
        firstName: row.firstName,
        lastName: row.lastName,
        dateOfBirth: row.dateOfBirth ? String(row.dateOfBirth).slice(0, 10) : "",
        nationality: row.nationality,
        position: row.position,
        teamId: row.teamId ?? "",
        shirtNumber: row.shirtNumber ?? "",
        heightCm: row.heightCm ?? "",
        weightKg: row.weightKg ?? "",
        preferredFoot: row.preferredFoot ?? "",
        email: row.email ?? "",
        phone: row.phone ?? "",
        dataTier: row.dataTier ?? "",
      })}
      onCreate={(values) => create.mutateAsync(values)}
      onUpdate={(id, values) => update.mutateAsync({ id, input: values })}
      onDelete={(id) => remove.mutateAsync(id)}
    />
  );
};

export default PlayersAdmin;
