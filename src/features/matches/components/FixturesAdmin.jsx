import { useState } from "react";
import { useTranslation } from "react-i18next";
import CrudPanel from "../../locations/components/CrudPanel";
import { useFixtures, useCreateFixture, useUpdateFixture, useDeleteFixture } from "../hooks/useMatches";
import { useStages, useCompetitions } from "../../competitions/hooks/useCompetitions";
import { toDateInput } from "../../../lib/dateTime";

const GEO = ["platform:configure", "editorial:access"];
const LIMIT = 15;

/**
 * Panel admin de jornadas (CRUD real contra la API). Una jornada es el
 * "matchday N" de una fase; los partidos cuelgan de ella. El selector de fase
 * muestra "Competición · Fase".
 */
const FixturesAdmin = () => {
  const { t } = useTranslation();
  const [page, setPage] = useState(1);
  const fixtures = useFixtures({ page, limit: LIMIT });
  const stages = useStages({ page: 1, limit: 200 });
  const competitions = useCompetitions({ page: 1, limit: 200 });
  const create = useCreateFixture();
  const update = useUpdateFixture();
  const remove = useDeleteFixture();

  const competitionName = (id) => competitions.data?.items?.find((c) => c.id === id)?.name;
  const stageLabel = (s) => (s ? `${competitionName(s.competitionId) ?? "—"} · ${s.name}` : "—");
  const stageOptions = (stages.data?.items ?? []).map((s) => ({ value: s.id, label: stageLabel(s) }));
  const stageOf = (id) => stages.data?.items?.find((s) => s.id === id);

  return (
    <CrudPanel
      id="fixtures"
      title={t("sections.fixtures")}
      icon="calendar-days"
      permission={GEO}
      createLabel={t("actions.addFixture", "Add matchday")}
      empty="No matchdays yet — add one above."
      rows={(fixtures.data?.items ?? []).map((f) => ({ ...f, name: `MD ${f.matchdayNumber}` }))}
      loading={fixtures.isLoading}
      loadError={fixtures.isError ? fixtures.error?.message : undefined}
      page={page}
      totalPages={fixtures.data?.meta?.totalPages ?? 1}
      onPageChange={setPage}
      busy={create.isPending || update.isPending || remove.isPending}
      fields={[
        { name: "stageId", label: "Stage", type: "select", required: true, options: stageOptions, placeholder: "Select a stage" },
        { name: "matchdayNumber", label: "Matchday", type: "number", required: true, placeholder: "e.g. 1" },
        { name: "label", label: "Label", placeholder: "e.g. Round of 16 — 1st leg" },
        { name: "scheduledDate", label: "Date", type: "date" },
      ]}
      columns={[
        { key: "stage", label: "Stage", render: (r) => stageLabel(stageOf(r.stageId)) },
        { key: "matchdayNumber", label: "MD", align: "center" },
        { key: "label", label: "Label", render: (r) => r.label ?? "—" },
        { key: "scheduledDate", label: "Date", render: (r) => toDateInput(r.scheduledDate) || "—" },
      ]}
      toFormValues={(row) => ({
        stageId: row.stageId ?? "",
        matchdayNumber: row.matchdayNumber ?? "",
        label: row.label ?? "",
        scheduledDate: toDateInput(row.scheduledDate),
      })}
      onCreate={(values) => create.mutateAsync(values)}
      onUpdate={(id, values) => update.mutateAsync({ id, input: values })}
      onDelete={(id) => remove.mutateAsync(id)}
    />
  );
};

export default FixturesAdmin;
