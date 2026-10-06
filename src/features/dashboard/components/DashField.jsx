import PropTypes from "prop-types";

/**
 * Labeled form field wrapper used inside dashboard forms. It is presentational:
 * the actual `<input>`/`<select>` (bound to react-hook-form) is passed as
 * children, so EntityForm controls registration while DashField owns layout.
 */
const DashField = ({ label, error, children }) => (
  <label className="dash-field">
    <span className="ik">{label}</span>
    {children}
    {error && <span className="red" style={{ fontSize: "var(--fs-sm)" }}>{error}</span>}
  </label>
);

DashField.propTypes = {
  label: PropTypes.node.isRequired,
  error: PropTypes.string,
  children: PropTypes.node,
};

export default DashField;
