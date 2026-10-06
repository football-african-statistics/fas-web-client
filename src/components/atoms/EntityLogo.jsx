import { useState } from "react";
import PropTypes from "prop-types";

/** Logo de la CAF: el más representativo cuando algo no tiene logo propio. */
const CAF_LOGO = `${import.meta.env.BASE_URL}logos/competitions/caf.png`;

/**
 * Logo de una liga, competición o academia (`src`, de Wikipedia con
 * `pnpm data:logos`, o el escudo de la federación del país cuando no tiene
 * logo propio). Sin logo (o si la imagen falla), `fallback`: por defecto el de
 * la CAF, nunca iniciales.
 */
const EntityLogo = ({ src, name, size = 32, fallback = CAF_LOGO }) => {
  // Imágenes que han fallado: se pasa a la siguiente de la lista.
  const [failed, setFailed] = useState(() => new Set());
  const url = [src, fallback, CAF_LOGO].find((u) => u && !failed.has(u));
  const box = { width: size, height: size, flexShrink: 0, borderRadius: Math.round(size / 5), verticalAlign: "middle" };
  if (!url) return <span aria-hidden="true" title={name} style={{ ...box, display: "inline-block" }} />;
  return <img key={url} src={url} alt="" title={name} loading="lazy" onError={() => setFailed((s) => new Set(s).add(url))} style={{ ...box, objectFit: "contain" }} />;
};

EntityLogo.propTypes = { src: PropTypes.string, name: PropTypes.string.isRequired, size: PropTypes.number, fallback: PropTypes.string };

export default EntityLogo;
