import PropTypes from "prop-types";

const Typography = ({
  children,
  variant = "body",
  className = "",
  as: Component = "p",
}) => {
  const variants = {
    h1: "text-4xl font-bold",
    h2: "text-3xl font-bold",
    h3: "text-2xl font-semibold",
    h4: "text-xl font-semibold",
    body: "text-base",
    small: "text-sm",
    caption: "text-xs text-[color:var(--text3)]",
  };

  return (
    <Component className={`${variants[variant]} ${className}`}>
      {children}
    </Component>
  );
};

Typography.propTypes = {
  children: PropTypes.node.isRequired,
  variant: PropTypes.oneOf([
    "h1",
    "h2",
    "h3",
    "h4",
    "body",
    "small",
    "caption",
  ]),
  className: PropTypes.string,
  as: PropTypes.string,
};

export default Typography;
