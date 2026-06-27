import PropTypes from "prop-types";

/** Quick-fill chip for a demo account on the login screen. */
const DemoAccountChip = ({ avatar, label, title, onClick }) => (
  <button type="button" onClick={onClick} className="dash-chip" title={title}>
    <span>{avatar}</span> {label}
  </button>
);

DemoAccountChip.propTypes = {
  avatar: PropTypes.node,
  label: PropTypes.string.isRequired,
  title: PropTypes.string,
  onClick: PropTypes.func,
};

export default DemoAccountChip;
