import PropTypes from "prop-types";
import { Link } from "react-router-dom";

/**
 * Sidebar navigation link. Renders a react-router <Link> when `to` is set
 * (cross-route navigation), otherwise a plain anchor for in-page `#section`
 * jumps. Keeps the icon + label layout consistent across both.
 */
const DashNavLink = ({ to, href, icon, children, className = "" }) => {
  const content = (
    <>
      <span className="dash-nav-icon">{icon}</span>
      {children}
    </>
  );
  const cls = `dash-nav-link ${className}`.trim();
  return to ? (
    <Link to={to} className={cls}>{content}</Link>
  ) : (
    <a href={href} className={cls}>{content}</a>
  );
};

DashNavLink.propTypes = {
  to: PropTypes.string,
  href: PropTypes.string,
  icon: PropTypes.node,
  children: PropTypes.node,
  className: PropTypes.string,
};

export default DashNavLink;
