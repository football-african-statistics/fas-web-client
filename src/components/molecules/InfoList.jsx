import PropTypes from "prop-types";

/**
 * Key/value list (design-system .info-list / .info-row).
 * `rows` is an array of { k, v, vClassName }.
 */
const InfoList = ({ rows, className = "", style }) => (
  <div className={`info-list ${className}`} style={style}>
    {rows.map((row, i) => (
      <div className="info-row" key={i}>
        <span className="ik">{row.k}</span>
        <span className={`iv ${row.vClassName || ""}`} style={row.vStyle} onClick={row.onClick}>
          {row.v}
        </span>
      </div>
    ))}
  </div>
);

InfoList.propTypes = {
  rows: PropTypes.arrayOf(
    PropTypes.shape({
      k: PropTypes.node,
      v: PropTypes.node,
      vClassName: PropTypes.string,
      vStyle: PropTypes.object,
      onClick: PropTypes.func,
    }),
  ).isRequired,
  className: PropTypes.string,
  style: PropTypes.object,
};

export default InfoList;
