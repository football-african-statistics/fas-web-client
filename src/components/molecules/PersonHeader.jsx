import PropTypes from "prop-types";
import NameTail from "../atoms/NameTail";

/**
 * Cabecera de la ficha de una persona (árbitro, entrenador, agente) con el
 * mismo estilo que la del jugador y el club (.ch-hero): foto o silueta,
 * nombre, líneas de contexto y etiquetas a la izquierda; hasta seis cifras en
 * el centro; y un bloque propio a la derecha (campo, categoría, valor…).
 * `stats`: [{ label, value, sub?, color? }]. `star`: estrella de Favoritos junto al nombre.
 */
const PersonHeader = ({ photo, name, lines = [], badges, stats, aside, star }) => (
  <div className="club-hero ch-hero">
    <div className="ch-inner">
      <div className="ch-id">
        <span className="pt-hero-photo">{photo}</span>
        <div className="ch-name"><NameTail name={name}>{star}</NameTail></div>
        {lines.filter(Boolean).map((l, i) => <div key={i} style={{ fontSize: "var(--fs-sm)", color: "var(--text2)", display: "inline-flex", alignItems: "center", gap: 6 }}>{l}</div>)}
        {badges && <div style={{ display: "flex", gap: 6, flexWrap: "wrap", justifyContent: "center" }}>{badges}</div>}
      </div>
      <div className="ch-stats">
        {stats.map((s) => (
          <div key={s.label} className="ch-stat">
            <div className="ch-lbl">{s.label}</div>
            <div className="ch-big" style={s.color ? { color: s.color } : undefined}>{s.value}</div>
            {s.sub && <div className="ch-split">{s.sub}</div>}
          </div>
        ))}
      </div>
      <div className="ch-pitch">{aside}</div>
    </div>
  </div>
);

PersonHeader.propTypes = {
  photo: PropTypes.node.isRequired,
  name: PropTypes.string.isRequired,
  lines: PropTypes.arrayOf(PropTypes.node),
  badges: PropTypes.node,
  stats: PropTypes.arrayOf(PropTypes.shape({ label: PropTypes.string.isRequired, value: PropTypes.node, sub: PropTypes.node, color: PropTypes.string })).isRequired,
  aside: PropTypes.node,
  star: PropTypes.node,
};

export default PersonHeader;
