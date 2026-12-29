import PropTypes from "prop-types";
import Icon from "../../../components/atoms/Icon";

/** Round avatar holding an emoji/initial. Used in the topbar and profile cards. */
const DashAvatar = ({ children, size = 38 }) => (
  <div className="dash-avatar" style={{ width: size, height: size, fontSize: Math.round(size * 0.47) }}>
    {typeof children === "string" ? <Icon name={children} size={Math.round(size * 0.47)} /> : children}
  </div>
);

DashAvatar.propTypes = {
  children: PropTypes.node,
  size: PropTypes.number,
};

export default DashAvatar;
