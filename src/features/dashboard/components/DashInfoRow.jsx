import PropTypes from "prop-types";

/** Key/value row used across dashboard cards (design-system .info-row). */
const DashInfoRow = ({ label, children }) => (
  <div className="info-row">
    <span className="ik">{label}</span>
    <span className="iv">{children}</span>
  </div>
);

DashInfoRow.propTypes = {
  label: PropTypes.node.isRequired,
  children: PropTypes.node,
};

export default DashInfoRow;
