import PropTypes from "prop-types";

const Button = ({
  children,
  onClick,
  variant = "primary",
  className = "",
  ...props
}) => {
  const baseStyles =
    "px-5 py-2.5 rounded-lg font-bold transition-all duration-200 text-sm flex items-center justify-center cursor-pointer";
  const variants = {
    primary: "bg-[#00D46A] text-[#050B14] hover:bg-[#00B85C] shadow-lg shadow-emerald-500/10",
    secondary: "bg-[#0C1625] text-white border border-white/10 hover:bg-[#12213a] hover:border-white/20",
    outline: "border border-white/20 text-white/90 hover:border-white/40 hover:text-white bg-transparent",
  };

  return (
    <button
      className={`${baseStyles} ${variants[variant]} ${className}`}
      onClick={onClick}
      {...props}
    >
      {children}
    </button>
  );
};

Button.propTypes = {
  children: PropTypes.node.isRequired,
  onClick: PropTypes.func,
  variant: PropTypes.oneOf(["primary", "secondary", "outline"]),
  className: PropTypes.string,
};

export default Button;
