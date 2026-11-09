import PropTypes from "prop-types";
import Badge from "../../../components/atoms/Badge";

/** Lista de cruces "A vs B" con una etiqueta por cruce (QF 1, SF 2…). */
const TieList = ({ ties, variant = "gold" }) => (
  <>
    {ties.map((d, i) => (
      <div key={d.id ?? i} style={{ padding: "12px 0", borderBottom: i < ties.length - 1 ? "1px solid var(--border)" : "none", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div>
          <div style={{ fontSize: 12, fontWeight: 700 }} className={d.winner === "a" ? "green" : undefined}>{d.a}</div>
          <div style={{ fontSize: "var(--fs-xs)", color: "var(--text3)" }}>vs</div>
          <div style={{ fontSize: 12, fontWeight: 700 }} className={d.winner === "b" ? "green" : undefined}>{d.b}</div>
        </div>
        <Badge variant={variant}>{d.tag}</Badge>
      </div>
    ))}
  </>
);

TieList.propTypes = {
  ties: PropTypes.arrayOf(
    PropTypes.shape({
      id: PropTypes.string,
      a: PropTypes.string.isRequired,
      b: PropTypes.string.isRequired,
      tag: PropTypes.string,
      winner: PropTypes.oneOf(["a", "b"]),
    }),
  ).isRequired,
  variant: PropTypes.string,
};

export default TieList;
