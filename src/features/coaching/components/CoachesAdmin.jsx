import { useState } from "react";
import { useTranslation } from "react-i18next";
import CrudPanel from "../../locations/components/CrudPanel";
import { useCoaches, useCreateCoach, useUpdateCoach, useDeleteCoach } from "../hooks/useCoaching";
import { useTeams } from "../../teams/hooks/useTeams";

const GEO = ["platform:configure", "editorial:access"];
const GLOBAL = ["platform:configure", "editorial:global"];
const LIMIT = 15;

/** "en, fr" → ["en","fr"] (omite vacíos). */
const toList = (value) =>
  String(value ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

/**
 * Panel admin de entrenadores (CRUD real contra la API). `languages` se captura
 * como texto separado por comas y se convierte a lista de strings (lo que exige
 * CreateCoachInput). El selector de equipo actual se alimenta de `useTeams` y es
 * opcional. Las escrituras requieren token SUPER_ADMIN.
 */
const CoachesAdmin = () => {
  const { t } = useTranslation();
  const [page, setPage] = useState(1);
  const coaches = useCoaches({ page, limit: LIMIT });
  const teams = useTeams({ page: 1, limit: 300 });
  const create = useCreateCoach();
  const update = useUpdateCoach();
  const remove = useDeleteCoach();

  const teamOptions = (teams.data?.items ?? []).map((tm) => ({ value: tm.id, label: tm.name }));
  const teamName = (id) => (id ? teams.data?.items?.find((tm) => tm.id === id)?.name ?? id : "—");

  // Convierte el texto de `languages` en lista antes de enviar a la API.
  const withLanguages = (values) => ({ ...values, languages: toList(values.languages) });

  return (
    <CrudPanel
      id="coaches"
      title={t("sections.coaches")}
      icon="briefcase"
      permission={GEO}
      createPermission={GLOBAL}
      createLabel={t("actions.addCoach", "Add coach")}
      empty="No coaches yet — add one above."
      rows={coaches.data?.items ?? []}
      loading={coaches.isLoading}
      loadError={coaches.isError ? coaches.error?.message : undefined}
      page={page}
      totalPages={coaches.data?.meta?.totalPages ?? 1}
      onPageChange={setPage}
      busy={create.isPending || update.isPending || remove.isPending}
      fields={[
        { name: "firstName", label: "First name", required: true, placeholder: "e.g. Walid" },
        { name: "lastName", label: "Last name", required: true, placeholder: "e.g. Regragui" },
        { name: "dateOfBirth", label: "Date of birth", type: "date", required: true },
        { name: "nationality", label: "Nationality", required: true, placeholder: "e.g. Morocco" },
        { name: "licenseType", label: "License", required: true, placeholder: "e.g. UEFA Pro" },
        { name: "languages", label: "Languages", required: true, placeholder: "Comma-separated, e.g. ar, fr, en" },
        { name: "currentTeamId", label: "Current team", type: "select", options: teamOptions, placeholder: "No team" },
        { name: "contractUntil", label: "Contract until", type: "date" },
        { name: "assistantName", label: "Assistant", placeholder: "Assistant coach" },
      ]}
      columns={[
        { key: "name", label: "Coach", render: (r) => `${r.firstName} ${r.lastName}` },
        { key: "nationality", label: "Nationality" },
        { key: "licenseType", label: "License" },
        { key: "languages", label: "Languages", render: (r) => (r.languages ?? []).join(", ") || "—" },
        { key: "currentTeamId", label: "Team", render: (r) => teamName(r.currentTeamId) },
      ]}
      toFormValues={(row) => ({
        firstName: row.firstName,
        lastName: row.lastName,
        dateOfBirth: row.dateOfBirth ? String(row.dateOfBirth).slice(0, 10) : "",
        nationality: row.nationality,
        licenseType: row.licenseType,
        languages: (row.languages ?? []).join(", "),
        currentTeamId: row.currentTeamId ?? "",
        contractUntil: row.contractUntil ? String(row.contractUntil).slice(0, 10) : "",
        assistantName: row.assistantName ?? "",
      })}
      onCreate={(values) => create.mutateAsync(withLanguages(values))}
      onUpdate={(id, values) => update.mutateAsync({ id, input: withLanguages(values) })}
      onDelete={(id) => remove.mutateAsync(id)}
    />
  );
};

export default CoachesAdmin;
