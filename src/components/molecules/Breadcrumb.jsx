import PropTypes from "prop-types";
import { Link } from "react-router-dom";

/** Breadcrumb bar (design-system .breadcrumb). items: { label, to? }. */
const Breadcrumb = ({ items }) => (
  <div className="breadcrumb">
    {items.map((item, i) => (
      <span key={i} style={{ display: "contents" }}>
        {i > 0 && <span className="bc-sep">›</span>}
        {item.to ? (
          <Link to={item.to} className="bc-item">{item.label}</Link>
        ) : (
          <div className={`bc-item ${i === items.length - 1 ? "active" : ""}`}>{item.label}</div>
        )}
      </span>
    ))}
  </div>
);

Breadcrumb.propTypes = {
  items: PropTypes.arrayOf(
    PropTypes.shape({ label: PropTypes.node, to: PropTypes.string }),
  ).isRequired,
};

export default Breadcrumb;
