import PropTypes from "prop-types";

/** Single stat box (design-system .sbox). variant: green|gold|blue|red|white. */
const StatBox = ({ value, label, variant = "green" }) => (
  <div className={`sbox ${variant === "green" ? "" : variant}`}>
    <div className="sbox-val">{value}</div>
    <div className="sbox-lbl">{label}</div>
  </div>
);

StatBox.propTypes = {
  value: PropTypes.node.isRequired,
  label: PropTypes.string.isRequired,
  variant: PropTypes.oneOf(["green", "gold", "blue", "red", "white"]),
};

export default StatBox;
