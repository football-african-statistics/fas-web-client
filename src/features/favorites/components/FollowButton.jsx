import PropTypes from "prop-types";
import { useSelector, useDispatch } from "react-redux";
import { useAuth } from "../../auth/hooks/useAuth";
import { favoritesForUser, addFavorite, removeFavorite } from "../../../app/slices/dataSlice";

/**
 * Botón seguir/dejar de seguir una entidad (club, jugador, liga…). Alimenta
 * Favoritos y las notificaciones. Solo se muestra a usuarios autenticados.
 */
const FollowButton = ({ kind, refId, label }) => {
  const { user, isAuthenticated } = useAuth();
  const dispatch = useDispatch();
  const favorites = useSelector((s) => favoritesForUser(s, user?.email));
  const existing = favorites.find((f) => f.kind === kind && f.refId === refId);

  if (!isAuthenticated) return null;

  return existing ? (
    <button type="button" className="dash-btn dash-btn-o" onClick={() => dispatch(removeFavorite(existing.id))}>★ Following</button>
  ) : (
    <button type="button" className="dash-btn dash-btn-g" onClick={() => dispatch(addFavorite({ userEmail: user.email, kind, refId, label }))}>☆ Follow</button>
  );
};

FollowButton.propTypes = {
  kind: PropTypes.string.isRequired,
  refId: PropTypes.string.isRequired,
  label: PropTypes.string.isRequired,
};

export default FollowButton;
