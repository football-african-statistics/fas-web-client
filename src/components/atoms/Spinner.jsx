import PropTypes from "prop-types";

/** Indicador de carga accesible para bloques y controles. */
const Spinner = ({ label, size = 18, className = "" }) => (
  <span
    role={label ? "status" : undefined}
    aria-live={label ? "polite" : undefined}
    className={`spinner ${className}`.trim()}
    aria-hidden={label ? undefined : true}
  >
    <span className="spinner-ring" style={{ width: size, height: size }} />
    {label ? <span className="spinner-label">{label}</span> : null}
  </span>
);

Spinner.propTypes = {
  label: PropTypes.node,
  size: PropTypes.number,
  className: PropTypes.string,
};

export default Spinner;