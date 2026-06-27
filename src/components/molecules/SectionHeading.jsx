import PropTypes from "prop-types";

/** "⚽ Men's Football" style section heading with optional subtitle + right slot. */
const SectionHeading = ({ title, subtitle, right, style }) => (
  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14, ...style }}>
    <div>
      <div style={{ fontFamily: "var(--head)", fontSize: 20, fontWeight: 800, marginBottom: 2 }}>{title}</div>
      {subtitle && <div style={{ fontSize: 12, color: "var(--text3)" }}>{subtitle}</div>}
    </div>
    {right}
  </div>
);

SectionHeading.propTypes = {
  title: PropTypes.node.isRequired,
  subtitle: PropTypes.node,
  right: PropTypes.node,
  style: PropTypes.object,
};

export default SectionHeading;
