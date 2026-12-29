import { Link } from "react-router-dom";
import { useSelector } from "react-redux";
import { useTranslation } from "react-i18next";
import { useAuth } from "../../auth/hooks/useAuth";
import { selectFavorites, favoritesOf } from "../../../app/slices/dataSlice";
import Icon from "../../../components/atoms/Icon";

/** Acceso a /favorites en la barra superior, con el número de favoritos. */
const FavoritesLink = () => {
  const { t } = useTranslation();
  const { user } = useAuth();
  const count = favoritesOf(useSelector(selectFavorites), user?.email).length;
  const label = t("favorites.title", "Favourites");
  return (
    <Link to="/favorites" className="fav-link" aria-label={count ? `${label} (${count})` : label} title={label}>
      <Icon name="⭐" size={18} />{count > 0 && <span className="fav-count" aria-hidden="true">{count > 99 ? "99+" : count}</span>}
    </Link>
  );
};

export default FavoritesLink;
