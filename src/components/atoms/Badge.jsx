import PropTypes from "prop-types";

/**
 * Pill badge. `variant` maps to the design-system colour classes:
 * green (bg), gold (bgold), blue (bblue), red (bred), dim (bdim).
 */
const VARIANT_CLASS = {
  green: "bg",
  gold: "bgold",
  blue: "bblue",
  red: "bred",
  dim: "bdim",
};

const Badge = ({ children, variant = "green", className = "", ...props }) => (
  <span className={`badge ${VARIANT_CLASS[variant] || "bg"} ${className}`} {...props}>
    {children}
  </span>
);

Badge.propTypes = {
  children: PropTypes.node.isRequired,
  variant: PropTypes.oneOf(["green", "gold", "blue", "red", "dim"]),
  className: PropTypes.string,
};

export default Badge;
