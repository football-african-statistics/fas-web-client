import { useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import CrudPanel from "../../locations/components/CrudPanel";
import {
  useCoaches,
  useCoachHistories,
  useCreateCoachHistory,
  useUpdateCoachHistory,
  useDeleteCoachHistory,
} from "../hooks/useCoaching";

const GEO = ["platform:configure", "editorial:access"];
const GLOBAL = ["platform:configure", "editorial:global"];
const LIMIT = 15;

/**
 * Panel admin del historial de entrenadores (CRUD real). El selector de
 * entrenador se alimenta de `useCoaches`. El backend no permite cambiar el
 * `coachId` al editar (no está en UpdateCoachHistoryInput), así que onUpdate lo
 * omite. Las escrituras requieren token SUPER_ADMIN.
 */
const CoachHistoriesAdmin = () => {
  const { t } = useTranslation();
  const [page, setPage] = useState(1);
  const histories = useCoachHistories({ page, limit: LIMIT });
  const coaches = useCoaches({ page: 1, limit: 300 });
  const create = useCreateCoachHistory();
  const update = useUpdateCoachHistory();
  const remove = useDeleteCoachHistory();

  const coachOptions = (coaches.data?.items ?? []).map((c) => ({ value: c.id, label: `${c.firstName} ${c.lastName}` }));
  const coachName = (id) => {
    const c = coaches.data?.items?.find((x) => x.id === id);
    return c ? `${c.firstName} ${c.lastName}` : id ?? "—";
  };

  return (
    <CrudPanel
      id="coachHistory"
      title={t("sections.coachHistory")}
      icon="scroll-text"
      permission={GEO}
      createPermission={GLOBAL}
      createLabel={t("actions.addCoachHistory", "Add history entry")}
      empty="No coach history yet — add one above."
      rows={histories.data?.items ?? []}
      loading={histories.isLoading}
      loadError={histories.isError ? histories.error?.message : undefined}
      page={page}
      totalPages={histories.data?.meta?.totalPages ?? 1}
      onPageChange={setPage}
      busy={create.isPending || update.isPending || remove.isPending}
      fields={[
        { name: "coachId", label: "Coach", type: "select", required: true, options: coachOptions, placeholder: "Select a coach" },
        { name: "teamName", label: "Team", required: true, placeholder: "e.g. Al Ahly" },
        { name: "countryCode", label: "Country code", required: true, placeholder: "e.g. EG" },
        { name: "role", label: "Role", placeholder: "e.g. Head coach" },
        { name: "startYear", label: "Start year", type: "number", required: true, placeholder: "e.g. 2019" },
        { name: "endYear", label: "End year", type: "number", placeholder: "e.g. 2022" },
        { name: "achievementBadge", label: "Achievement", placeholder: "e.g. CAF Champions League" },
      ]}
      columns={[
        { key: "coach", label: "Coach", render: (r) => coachName(r.coachId) },
        { key: "teamName", label: "Team" },
        { key: "role", label: "Role", render: (r) => r.role ?? "—" },
        { key: "years", label: "Years", align: "center", render: (r) => `${r.startYear}–${r.endYear ?? ""}` },
        { key: "view", label: "", align: "right", render: (r) => <Link to={`/coach-history/${r.id}`} className="blue" style={{ fontSize: 12 }}>View</Link> },
      ]}
      toFormValues={(row) => ({
        coachId: row.coachId ?? "",
        teamName: row.teamName,
        countryCode: row.countryCode,
        role: row.role ?? "",
        startYear: row.startYear ?? "",
        endYear: row.endYear ?? "",
        achievementBadge: row.achievementBadge ?? "",
      })}
      onCreate={(values) => create.mutateAsync(values)}
      onUpdate={(id, values) => {
        // coachId no es editable (no está en UpdateCoachHistoryInput).
        const { coachId, ...rest } = values;
        void coachId;
        return update.mutateAsync({ id, input: rest });
      }}
      onDelete={(id) => remove.mutateAsync(id)}
    />
  );
};

export default CoachHistoriesAdmin;
