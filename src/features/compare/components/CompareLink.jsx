import PropTypes from "prop-types";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import Icon from "../../../components/atoms/Icon";

/**
 * "⚖️" junto al nombre en la ficha de un jugador: abre Comparar con él ya elegido
 * (`?a=` con su clave de useValuedPlayers o, si no se conoce, su nombre). Así la
 * comparación está a un clic llegue uno a la ficha desde el club, la búsqueda o
 * la selección.
 */
const CompareLink = ({ player, name }) => {
  const { t } = useTranslation();
  const text = t("compare.withPlayer", { name, defaultValue: "Compare {{name}} with another player" });
  return (
    <Link to={`/compare?a=${encodeURIComponent(player)}`} className="fav-star" aria-label={text} title={text} style={{ textDecoration: "none" }}>
      <Icon name="⚖" size={18} />
    </Link>
  );
};

CompareLink.propTypes = { player: PropTypes.string.isRequired, name: PropTypes.string.isRequired };

export default CompareLink;
