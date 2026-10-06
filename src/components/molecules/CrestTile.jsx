import PropTypes from "prop-types";
import { Link } from "react-router-dom";
import EntityLogo from "../atoms/EntityLogo";

/**
 * Escudo grande sobre un recuadro claro, con un dato breve debajo del escudo
 * (temporada, año…) y el nombre fuera del recuadro, al estilo de los portales
 * de datos. Con `to` es un enlace; `dim` atenúa lo que aún no tiene contenido.
 */
const CrestTile = ({ to, src, name, caption, title, dim = false }) => {
  const Tag = to ? Link : "div";
  return (
    <Tag {...(to ? { to } : {})} className={`crest-tile${dim ? " dim" : ""}${to ? "" : " static"}`} title={title ?? name}>
      <div className="ct-box">
        <EntityLogo src={src} name={name} size={88} />
        {caption && <div className="ct-cap">{caption}</div>}
      </div>
      <div className="ct-name">{name}</div>
    </Tag>
  );
};

CrestTile.propTypes = {
  to: PropTypes.string,
  src: PropTypes.string,
  name: PropTypes.string.isRequired,
  caption: PropTypes.node,
  title: PropTypes.string,
  dim: PropTypes.bool,
};

export const CrestGrid = ({ children }) => <div className="crest-grid">{children}</div>;

CrestGrid.propTypes = { children: PropTypes.node };

export default CrestTile;
