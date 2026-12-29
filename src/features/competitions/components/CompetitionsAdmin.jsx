import { useState } from "react";
import PropTypes from "prop-types";
import { useTranslation } from "react-i18next";
import CrudPanel from "../../locations/components/CrudPanel";
import {
  useCompetitions,
  useCreateCompetition,
  useUpdateCompetition,
  useDeleteCompetition,
  useRecalculateCompetitionStats,
  useSeasons,
} from "../hooks/useCompetitions";
import { useFederations } from "../../governance/hooks/useGovernance";
import { useCountries } from "../../countries/hooks/useCountries";
import Icon from "../../../components/atoms/Icon";

const GEO = ["platform:configure", "editorial:access"];
const GLOBAL = ["platform:configure", "editorial:global"];
const LIMIT = 15;

/**
 * Botón por fila que encola el recálculo de estadísticas de una competición
 * (FP-55). El trabajo es asíncrono en el backend; aquí solo reflejamos el
 * encolado ("Queued") y volvemos a habilitar tras unos segundos.
 */
const RecalcStatsButton = ({ competitionId }) => {
  const { t } = useTranslation();
  const recalc = useRecalculateCompetitionStats();
  const [queued, setQueued] = useState(false);

  const onClick = async () => {
    try {
      await recalc.mutateAsync(competitionId);
      setQueued(true);
      setTimeout(() => setQueued(false), 5000);
    } catch {
      /* el error se refleja en recalc.error */
    }
  };

  return (
    <button
      type="button"
      className="dash-btn dash-btn-o"
      style={{ fontSize: 12 }}
      onClick={onClick}
      disabled={recalc.isPending || queued}
      title={t("competitions.recalcHint", "Recalculate standings and player stats")}
    >
      {recalc.isPending
        ? t("competitions.recalcing", "Recalculating…")
        : queued
          ? <><Icon name="check" size={13} /> {t("competitions.recalcQueued", "Queued")}</>
          : <><Icon name="refresh-cw" size={13} /> {t("competitions.recalc", "Recalc stats")}</>}
    </button>
  );
};

RecalcStatsButton.propTypes = {
  competitionId: PropTypes.string.isRequired,
};

/** Tipos de competición admitidos por el backend (CompetitionType.competitionType). */
const COMPETITION_TYPES = [
  { value: "LEAGUE", label: "League" },
  { value: "CUP", label: "Cup" },
  { value: "HYBRID", label: "Hybrid (groups + knockout)" },
];

/**
 * Panel admin de competiciones (CRUD real contra la API). Los selectores de
 * temporada, federación y país se alimentan de la API. Sin país la competición
 * es internacional (p. ej. AFCON, CAF Champions League).
 */
const CompetitionsAdmin = () => {
  const { t } = useTranslation();
  const [page, setPage] = useState(1);
  const competitions = useCompetitions({ page, limit: LIMIT });
  const seasons = useSeasons({ page: 1, limit: 100 });
  const federations = useFederations({ page: 1, limit: 300 });
  const countries = useCountries({ page: 1, limit: 300 });
  const create = useCreateCompetition();
  const update = useUpdateCompetition();
  const remove = useDeleteCompetition();

  const seasonOptions = (seasons.data?.items ?? []).map((s) => ({ value: s.id, label: s.name }));
  const federationOptions = (federations.data?.items ?? []).map((f) => ({ value: f.id, label: f.name }));
  const countryOptions = (countries.data?.items ?? []).map((c) => ({ value: c.isoCode, label: `${c.name} (${c.isoCode})` }));
  const seasonName = (id) => seasons.data?.items?.find((s) => s.id === id)?.name ?? "—";

  return (
    <CrudPanel
      id="competitions"
      title={t("sections.competitions")}
      icon="trophy"
      permission={GEO}
      createPermission={GLOBAL}
      createLabel={t("actions.addCompetition", "Add competition")}
      empty="No competitions yet — add one above."
      rows={competitions.data?.items ?? []}
      loading={competitions.isLoading}
      loadError={competitions.isError ? competitions.error?.message : undefined}
      page={page}
      totalPages={competitions.data?.meta?.totalPages ?? 1}
      onPageChange={setPage}
      busy={create.isPending || update.isPending || remove.isPending}
      fields={[
        { name: "name", label: "Competition", required: true, placeholder: "e.g. Botola Pro" },
        { name: "code", label: "Code", required: true, placeholder: "e.g. AFCON-2025 · MAR-BOTOLA" },
        { name: "seasonId", label: "Season", type: "select", required: true, options: seasonOptions, placeholder: "Select a season" },
        { name: "competitionType", label: "Type", type: "select", required: true, options: COMPETITION_TYPES, placeholder: "Select a type" },
        { name: "divisionLevel", label: "Division", type: "number", placeholder: "1 = top division" },
        { name: "countryCode", label: "Country", type: "select", options: countryOptions, placeholder: "International (no country)" },
        { name: "federationId", label: "Federation", type: "select", options: federationOptions, placeholder: "Select a federation" },
        { name: "gender", label: "Gender", type: "select", placeholder: "Select gender", options: [
          { value: "MASCULINE", label: "Masculine" },
          { value: "FEMININE", label: "Feminine" },
        ] },
        { name: "isActive", label: "Active", type: "boolean", placeholder: "Is it active?" },
        { name: "logoUrl", label: "Logo URL", placeholder: "https://…" },
      ]}
      columns={[
        { key: "name", label: "Competition" },
        { key: "code", label: "Code" },
        { key: "season", label: "Season", render: (r) => seasonName(r.seasonId) },
        { key: "competitionType", label: "Type", align: "center" },
        { key: "divisionLevel", label: "Div.", align: "center" },
        { key: "countryCode", label: "Country", align: "center", render: (r) => r.countryCode ?? "Intl." },
        { key: "isActive", label: "Active", align: "center", render: (r) => (r.isActive ? <Icon name="check" size={14} /> : "—") },
        { key: "stats", label: "Stats", align: "center", render: (r) => <RecalcStatsButton competitionId={r.id} /> },
      ]}
      toFormValues={(row) => ({
        name: row.name,
        code: row.code,
        seasonId: row.seasonId ?? "",
        competitionType: row.competitionType ?? "",
        divisionLevel: row.divisionLevel ?? "",
        countryCode: row.countryCode ?? "",
        federationId: row.federationId ?? "",
        gender: row.gender ?? "",
        isActive: row.isActive ?? false,
        logoUrl: row.logoUrl ?? "",
      })}
      onCreate={(values) => create.mutateAsync(values)}
      onUpdate={(id, values) => update.mutateAsync({ id, input: values })}
      onDelete={(id) => remove.mutateAsync(id)}
    />
  );
};

export default CompetitionsAdmin;
