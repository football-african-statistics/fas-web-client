import { useState } from "react";
import PropTypes from "prop-types";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { FIFA_CODES } from "../data/fifaCodes";
import { flagUrl } from "../../map/data/countryCentroids";

const ISO_OF_FIFA = Object.fromEntries(Object.entries(FIFA_CODES).map(([iso, code]) => [code, iso]));

/** Silueta de jugador con la camiseta del club (cuando no hay foto). */
export const Silhouette = ({ shirt = "#8aa6c4" }) => (
  <svg viewBox="0 0 100 120" width="100%" height="100%" preserveAspectRatio="xMidYMax meet" aria-hidden="true">
    <circle cx="50" cy="38" r="20" fill="#c4ccd8" />
    <path d="M14 120 C14 86 30 70 50 70 C70 70 86 86 86 120 Z" fill={shirt} stroke="rgba(0,0,0,.18)" strokeWidth="1" />
  </svg>
);
Silhouette.propTypes = { shirt: PropTypes.string };

/**
 * Jugador de la plantilla como recuadro con su foto (o silueta), dorsal,
 * posición, nombre, nacionalidad (bandera si es africana), valor y cesión.
 */
const PlayerTile = ({ p, to, photo, credit, value, shirt, meta, sub }) => {
  const { t } = useTranslation();
  const [broken, setBroken] = useState(false);
  const natIso = ISO_OF_FIFA[p.nat];
  const captain = p.role === "captain" || p.captain;
  const Tag = to ? Link : "div";
  return (
    <Tag {...(to ? { to } : {})} className={`player-tile${to ? "" : " static"}`} title={[p.name, p.nat, p.loanFrom && t("pages.countryClub.onLoanFrom", { club: p.loanFrom, defaultValue: "on loan from {{club}}" })].filter(Boolean).join(" · ")}>
      <div className="pt-photo">
        {photo && !broken
          ? <img src={photo} alt={p.name} title={credit ? `${t("player.photoBy", "Photo")}: ${credit}` : undefined} loading="lazy" onError={() => setBroken(true)} />
          : <Silhouette shirt={shirt} />}
        <span className="pt-no">{p.no ?? "—"}</span>
        {p.pos && <span className="pt-pos">{p.pos}</span>}
        {captain && <span className="pt-cap" title={t("pages.player.captain", "Captain")}>C</span>}
      </div>
      <div className="pt-name">{p.name}</div>
      {meta ? <div className="pt-meta">{meta}</div> : (
      <div className="pt-meta">
        {p.nat && (
          <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
            {natIso && <img src={flagUrl(natIso)} alt="" style={{ width: 14, height: 10, objectFit: "cover", borderRadius: 1 }} />}
            {p.nat}
          </span>
        )}
        {value && <span className="gold" style={{ fontWeight: 700 }}>{value}</span>}
      </div>
      )}
      {sub && <div className="pt-loan">{sub}</div>}
      {p.loanFrom && <div className="pt-loan">{t("pages.countryClub.onLoanFrom", { club: p.loanFrom, defaultValue: "on loan from {{club}}" })}</div>}
    </Tag>
  );
};

PlayerTile.propTypes = {
  p: PropTypes.shape({ no: PropTypes.string, name: PropTypes.string.isRequired, pos: PropTypes.string, nat: PropTypes.string, role: PropTypes.string, loanFrom: PropTypes.string }).isRequired,
  to: PropTypes.string,
  meta: PropTypes.node,
  sub: PropTypes.node,
  photo: PropTypes.string,
  credit: PropTypes.string,
  value: PropTypes.string,
  shirt: PropTypes.string,
};

export default PlayerTile;
