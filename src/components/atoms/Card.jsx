import PropTypes from "prop-types";
import { IconText } from "./Icon";

/** Card container + header/body sub-parts (design-system .card family). */
export const Card = ({ children, className = "", style, ...props }) => (
  <div className={`card ${className}`} style={style} {...props}>
    {children}
  </div>
);

export const CardHead = ({ title, titleClassName = "", right, children, style }) => (
  <div className="card-head" style={style}>
    {title !== undefined ? <div className={`card-title ${titleClassName}`}>{typeof title === "string" ? <IconText text={title} size={16} /> : title}</div> : children}
    {right}
  </div>
);

export const CardBody = ({ children, className = "", style }) => (
  <div className={`card-body ${className}`} style={style}>
    {children}
  </div>
);

Card.propTypes = {
  children: PropTypes.node,
  className: PropTypes.string,
  style: PropTypes.object,
};
CardHead.propTypes = {
  title: PropTypes.node,
  titleClassName: PropTypes.string,
  right: PropTypes.node,
  children: PropTypes.node,
  style: PropTypes.object,
};
CardBody.propTypes = {
  children: PropTypes.node,
  className: PropTypes.string,
  style: PropTypes.object,
};

export default Card;
