import PropTypes from "prop-types";
import { NavLink } from "react-router-dom";
import Icon from "../../../components/atoms/Icon";

/**
 * Sidebar navigation link. Renders a react-router <NavLink> when `to` is set
 * (cross-route navigation, with an `active` class on the current route),
 * otherwise a plain anchor for in-page `#section` jumps. Keeps the icon +
 * label layout consistent across both. When `end` is set, the active match is
 * exact (used for the index route so it isn't active on every child route).
 */
const DashNavLink = ({ to, href, icon, children, className = "", end = false }) => {
  const content = (
    <>
      <span className="dash-nav-icon">
        {typeof icon === "string" ? <Icon name={icon} size={18} /> : icon}
      </span>
      {children}
    </>
  );
  const base = `dash-nav-link ${className}`.trim();
  return to ? (
    <NavLink
      to={to}
      end={end}
      className={({ isActive }) => (isActive ? `${base} active` : base)}
    >
      {content}
    </NavLink>
  ) : (
    <a href={href} className={base}>{content}</a>
  );
};

DashNavLink.propTypes = {
  to: PropTypes.string,
  href: PropTypes.string,
  icon: PropTypes.node,
  children: PropTypes.node,
  className: PropTypes.string,
  end: PropTypes.bool,
};

export default DashNavLink;
