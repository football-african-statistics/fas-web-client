import PropTypes from "prop-types";
import DashField from "../../dashboard/components/DashField";
import { useMatches } from "../hooks/useMatches";
import { useMatchContext } from "../hooks/useMatchContext";
import { formatDayMonthYear, splitDateTime } from "../../../lib/dateTime";

/**
 * Selector de partido para los paneles admin que trabajan "por partido"
 * (eventos, estadísticas, terna arbitral). Muestra "Local vs Visitante · fecha".
 * `onChange` recibe el partido completo (MatchType) o null.
 */
const MatchPicker = ({ value, onChange, label = "Match" }) => {
  const matches = useMatches({ page: 1, limit: 200 });
  const ctx = useMatchContext();
  const items = matches.data?.items ?? [];

  const labelOf = (m) => {
    const { date } = splitDateTime(m.kickOff);
    return `${ctx.teamName(m.homeTeamId) ?? "—"} vs ${ctx.teamName(m.awayTeamId) ?? "—"}${date ? ` · ${formatDayMonthYear(date)}` : ""}`;
  };

  return (
    <div style={{ marginBottom: 12, maxWidth: 420 }}>
      <DashField label={label}>
        <select
          className="dash-select"
          aria-label={label}
          value={value ?? ""}
          onChange={(e) => onChange(items.find((m) => m.id === e.target.value) ?? null)}
        >
          <option value="">{matches.isLoading ? "Loading…" : items.length ? "Select a match" : "No matches yet"}</option>
          {items.map((m) => <option key={m.id} value={m.id}>{labelOf(m)}</option>)}
        </select>
      </DashField>
    </div>
  );
};

MatchPicker.propTypes = {
  value: PropTypes.string,
  onChange: PropTypes.func.isRequired,
  label: PropTypes.string,
};

export default MatchPicker;
