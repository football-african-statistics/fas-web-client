import PropTypes from "prop-types";
import { IconText } from "../atoms/Icon";

/** "⚽ Men's Football" style section heading with optional subtitle + right slot. */
const SectionHeading = ({ title, subtitle, right, style }) => (
  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14, ...style }}>
    <div>
      <div style={{ fontFamily: "var(--head)", fontSize: 20, fontWeight: 800, marginBottom: 2 }}>{typeof title === "string" ? <IconText text={title} size={20} /> : title}</div>
      {subtitle && <div style={{ fontSize: 12, color: "var(--text3)" }}>{typeof subtitle === "string" ? <IconText text={subtitle} size={12} /> : subtitle}</div>}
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
