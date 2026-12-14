import { useEffect, useState } from "react";
import PropTypes from "prop-types";
import { useTranslation } from "react-i18next";
import DashField from "../../dashboard/components/DashField";

const POSITIONS = ["GOALKEEPER", "DEFENDER", "MIDFIELDER", "FORWARD"];

/**
 * Barra de filtros del panel admin de jugadores. El texto se aplica con un
 * pequeño debounce; los selects aplican en cambio inmediato. Cualquier cambio
 * resetea la paginación a la página 1 (lo hace el padre vía onFiltersChange).
 */
const PlayersFilterBar = ({ teams, filters, onFiltersChange }) => {
  const { t } = useTranslation();
  const [draft, setDraft] = useState(filters.name ?? "");

  useEffect(() => {
    const id = setTimeout(() => {
      if (draft !== (filters.name ?? "")) onFiltersChange({ ...filters, name: draft });
    }, 300);
    return () => clearTimeout(id);
  }, [draft, filters, onFiltersChange]);

  const teamOptions = (teams ?? []).map((tm) => ({ value: tm.id, label: tm.name }));

  return (
    <form
      className="players-filter-bar"
      aria-label={t("actions.search", "Search")}
      style={{ display: "flex", gap: 8, alignItems: "flex-end", marginBottom: 12, flexWrap: "wrap" }}
      onSubmit={(e) => e.preventDefault()}
    >
      <div style={{ minWidth: 220, flex: "1 1 220px" }}>
        <DashField label={t("actions.search", "Search")}>
          <input
            className="dash-input"
            aria-label={t("actions.search", "Search")}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder={t("players.searchPlaceholder", "First or last name…")}
          />
        </DashField>
      </div>
      <div style={{ minWidth: 170 }}>
        <DashField label={t("sections.teams", "Team")}>
          <select
            className="dash-select"
            aria-label={t("sections.teams", "Team")}
            value={filters.teamId ?? ""}
            onChange={(e) => onFiltersChange({ ...filters, teamId: e.target.value })}
          >
            <option value="">{t("players.allTeams", "All teams")}</option>
            {teamOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </DashField>
      </div>
      <div style={{ minWidth: 120 }}>
        <DashField label={t("players.nationality", "Nationality")}>
          <input
            className="dash-input"
            aria-label={t("players.nationality", "Nationality")}
            value={filters.nationality ?? ""}
            onChange={(e) => onFiltersChange({ ...filters, nationality: e.target.value.toUpperCase().slice(0, 3) })}
            placeholder="CMR"
            maxLength={3}
          />
        </DashField>
      </div>
      <div style={{ minWidth: 150 }}>
        <DashField label={t("players.position", "Position")}>
          <select
            className="dash-select"
            aria-label={t("players.position", "Position")}
            value={filters.position ?? ""}
            onChange={(e) => onFiltersChange({ ...filters, position: e.target.value })}
          >
            <option value="">{t("players.allPositions", "All positions")}</option>
            {POSITIONS.map((p) => <option key={p} value={p}>{p}</option>)}
          </select>
        </DashField>
      </div>
      {(filters.name || filters.teamId || filters.nationality || filters.position) && (
        <button
          type="button"
          className="dash-btn dash-btn-o"
          onClick={() => { setDraft(""); onFiltersChange({ name: "", teamId: "", nationality: "", position: "" }); }}
        >
          {t("actions.clear", "Clear")}
        </button>
      )}
    </form>
  );
};

PlayersFilterBar.propTypes = {
  teams: PropTypes.arrayOf(PropTypes.shape({ id: PropTypes.string, name: PropTypes.string })),
  filters: PropTypes.shape({
    name: PropTypes.string,
    teamId: PropTypes.string,
    nationality: PropTypes.string,
    position: PropTypes.string,
  }).isRequired,
  onFiltersChange: PropTypes.func.isRequired,
};

export default PlayersFilterBar;
