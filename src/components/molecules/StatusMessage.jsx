import PropTypes from "prop-types";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import Icon from "../atoms/Icon";

const ICON = { loading: null, error: "triangle-alert", notFound: "search", empty: "info" };

/** Término de búsqueda sugerido a partir del último tramo de la URL ("solomon-agbasi" → "solomon agbasi"). */
const guessTerm = (pathname) => {
  const last = decodeURIComponent(pathname.split("/").filter(Boolean).pop() ?? "");
  return /^[0-9a-f-]{20,}$/i.test(last) || /^\d+$/.test(last) ? "" : last.replace(/-/g, " ").trim();
};

/**
 * Mensaje de estado de una página o bloque, siempre traducido y con algo que hacer:
 * - `loading`: "Cargando…".
 * - `error`: qué ha pasado en palabras claras (no el error técnico) y "Reintentar"
 *   (`onRetry`) o recargar; además, ir al inicio.
 * - `notFound`: qué no se encontró (`title`), por qué puede pasar y cómo seguir:
 *   buscarlo (con el nombre de la URL), volver atrás o ir al inicio.
 * - `empty`: no hay datos y por qué (`detail`), sin ser un error.
 * `compact`: sin botones, para bloques dentro de una página.
 */
const StatusMessage = ({ kind, title, detail, onRetry, compact = false, search }) => {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const navigate = useNavigate();

  if (kind === "loading") {
    return <div className="dash-empty status-msg" role="status" aria-live="polite">{title ?? t("status.loading", "Loading…")}</div>;
  }

  const heading = title ?? {
    error: t("status.errorTitle", "We couldn't load this information"),
    notFound: t("status.notFoundTitle", "We couldn't find what you were looking for"),
    empty: t("status.emptyTitle", "No data yet"),
  }[kind];
  const text = detail ?? {
    error: t("status.errorDetail", "It may be a connection problem or a temporary problem with the FAS servers. Your filters are kept: try again in a few seconds."),
    notFound: t("status.notFoundDetail", "The link may be old, or the record may have changed name, club or competition. Try searching for it."),
    empty: null,
  }[kind];
  const term = search ?? (kind === "notFound" ? guessTerm(pathname) : "");

  return (
    <div className={`dash-empty status-msg status-${kind}`} role={kind === "error" ? "alert" : "status"}>
      <div className="status-title">{ICON[kind] && <span aria-hidden="true"><Icon name={ICON[kind]} size={16} /> </span>}<span>{heading}</span></div>
      {text && <p className="status-detail">{text}</p>}
      {!compact && kind !== "empty" && (
        <div className="status-actions">
          {kind === "error" && (
            <button type="button" className="dash-btn dash-btn-g" onClick={() => (onRetry ? onRetry() : window.location.reload())}>
              {t("status.retry", "Try again")}
            </button>
          )}
          {kind === "notFound" && (
            <Link to={term ? `/search?q=${encodeURIComponent(term)}` : "/search"} className="dash-btn dash-btn-g">
              {term ? t("status.searchFor", { term, defaultValue: "Search “{{term}}”" }) : t("status.search", "Search")}
            </Link>
          )}
          {kind === "notFound" && window.history.length > 1 && (
            <button type="button" className="dash-btn dash-btn-o" onClick={() => navigate(-1)}>{t("status.back", "Go back")}</button>
          )}
          <Link to="/" className="dash-btn dash-btn-o">{t("status.home", "Home")}</Link>
        </div>
      )}
    </div>
  );
};

StatusMessage.propTypes = {
  kind: PropTypes.oneOf(["loading", "error", "notFound", "empty"]).isRequired,
  title: PropTypes.node,
  detail: PropTypes.node,
  onRetry: PropTypes.func,
  compact: PropTypes.bool,
  search: PropTypes.string,
};

export default StatusMessage;
