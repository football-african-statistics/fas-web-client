import PropTypes from "prop-types";

/**
 * Nombre con un elemento (la estrella de Favoritos) pegado a su última
 * palabra, para que al partirse la línea no quede solo en la siguiente.
 */
const NameTail = ({ name, children }) => {
  if (!children) return name;
  const i = name.lastIndexOf(" ");
  return <>{name.slice(0, i + 1)}<span style={{ whiteSpace: "nowrap" }}>{name.slice(i + 1)}{children}</span></>;
};

NameTail.propTypes = { name: PropTypes.string.isRequired, children: PropTypes.node };

export default NameTail;
