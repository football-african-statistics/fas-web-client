import PropTypes from "prop-types";
import { useSelector, useDispatch } from "react-redux";
import { useTranslation } from "react-i18next";
import { useAuth } from "../../auth/hooks/useAuth";
import { selectFavorites, favoritesOf, addFavorite, removeFavorite } from "../../../app/slices/dataSlice";
import Icon from "../../../components/atoms/Icon";

/**
 * Estrella para añadir o quitar una ficha (jugador, club, selección,
 * entrenador, árbitro…) de Favoritos. Funciona sin cuenta: lo guardado sin
 * sesión queda en este navegador (dataSlice se persiste en localStorage).
 * `to`, `sub`, `iso`, `gender` y `club` sirven para pintarlo en /favorites.
 */
const FavoriteStar = ({
  kind,
  refId,
  label,
  to,
  sub,
  iso,
  gender,
  club,
  competitionId,
  teamId,
  playerId,
  size = 22,
}) => {
  const { t } = useTranslation();
  const { user } = useAuth();
  const dispatch = useDispatch();
  const all = useSelector(selectFavorites);
  const existing = favoritesOf(all, user?.email).find((f) => f.kind === kind && f.refId === refId);
  const text = existing ? t("favorites.remove", { name: label, defaultValue: "Remove {{name}} from favourites" }) : t("favorites.add", { name: label, defaultValue: "Add {{name}} to favourites" });
  const toggle = (e) => {
    e.preventDefault();
    e.stopPropagation();
    dispatch(
      existing
        ? removeFavorite(existing.id)
        : addFavorite({
            userEmail: user?.email ?? null,
            kind,
            refId,
            label,
            to,
            sub,
            iso,
            gender,
            club,
            competitionId,
            teamId,
            playerId,
          }),
    );
  };
  return (
    <button type="button" className={`fav-star${existing ? " on" : ""}`} aria-pressed={!!existing} aria-label={text} title={text} onClick={toggle} style={{ fontSize: size }}>
      <Icon name={existing ? "★" : "☆"} size={size} />
    </button>
  );
};

FavoriteStar.propTypes = {
  kind: PropTypes.string.isRequired,
  refId: PropTypes.string.isRequired,
  label: PropTypes.string.isRequired,
  to: PropTypes.string,
  sub: PropTypes.string,
  iso: PropTypes.string,
  gender: PropTypes.string,
  club: PropTypes.string,
  competitionId: PropTypes.string,
  teamId: PropTypes.string,
  playerId: PropTypes.string,
  size: PropTypes.number,
};

export default FavoriteStar;
