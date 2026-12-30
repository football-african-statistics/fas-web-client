import PropTypes from "prop-types";
import { IconText } from "../../../components/atoms/Icon";

/** Quick-fill chip for a demo account on the login screen. */
const DemoAccountChip = ({ avatar, label, title, onClick }) => (
  <button type="button" onClick={onClick} className="dash-chip" title={title}>
    <span>{typeof avatar === "string" ? <IconText text={avatar} size={15} /> : avatar}</span> {label}
  </button>
);

DemoAccountChip.propTypes = {
  avatar: PropTypes.node,
  label: PropTypes.string.isRequired,
  title: PropTypes.string,
  onClick: PropTypes.func,
};

export default DemoAccountChip;
