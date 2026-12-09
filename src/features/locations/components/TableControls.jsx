import PropTypes from "prop-types";

/**
 * Barra de controles externa a la tabla (filtros, paginación, etc.).
 * Mantiene el mismo aspecto en los listados administrativos sin encerrar los
 * controles dentro del Card que contiene la tabla.
 */
const TableControls = ({ children, position = "top", align = "between", className = "", style, ...props }) => (
  <div
    className={`table-controls table-controls-${position} ${className}`.trim()}
    style={{ justifyContent: align === "end" ? "flex-end" : align === "start" ? "flex-start" : "space-between", ...style }}
    {...props}
  >
    {children}
  </div>
);

TableControls.propTypes = {
  children: PropTypes.node,
  position: PropTypes.oneOf(["top", "bottom"]),
  align: PropTypes.oneOf(["start", "end", "between"]),
  className: PropTypes.string,
  style: PropTypes.object,
};

export default TableControls;