import PropTypes from "prop-types";

/**
 * Titled dashboard panel. Its `id` doubles as the in-page anchor target the
 * sidebar links to (scroll-margin handled in dashboard.css). Optional `actions`
 * slot sits on the right of the header (usually <DashAction> buttons).
 */
const DashSection = ({ id, title, icon, actions, children }) => (
  <section id={id} className="dash-section">
    <div className="dash-section-head">
      <h2 className="dash-section-title">
        {icon && <span style={{ marginRight: 8 }}>{icon}</span>}
        {title}
      </h2>
      {actions && <div style={{ display: "flex", gap: 8 }}>{actions}</div>}
    </div>
    <div className="dash-section-body">{children}</div>
  </section>
);

DashSection.propTypes = {
  id: PropTypes.string.isRequired,
  title: PropTypes.string.isRequired,
  icon: PropTypes.node,
  actions: PropTypes.node,
  children: PropTypes.node,
};

export default DashSection;
