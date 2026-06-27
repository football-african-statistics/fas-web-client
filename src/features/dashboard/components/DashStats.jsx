import PropTypes from "prop-types";
import StatBox from "../../../components/atoms/StatBox";

/** Responsive grid of StatBoxes. `items`: [{ value, label, variant }]. */
const DashStats = ({ items }) => (
  <div className="stat-grid" style={{ gridTemplateColumns: `repeat(${Math.min(items.length, 4)},1fr)` }}>
    {items.map((s, i) => (
      <StatBox key={i} value={s.value} label={s.label} variant={s.variant || "green"} />
    ))}
  </div>
);

DashStats.propTypes = {
  items: PropTypes.arrayOf(
    PropTypes.shape({
      value: PropTypes.node.isRequired,
      label: PropTypes.string.isRequired,
      variant: PropTypes.string,
    }),
  ).isRequired,
};

export default DashStats;
