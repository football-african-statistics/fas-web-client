import { useState } from "react";
import PropTypes from "prop-types";
import { flagUrl } from "../../map/data/countryCentroids";
import { nationalCrestOf, nationalCrestUrl } from "../data/teams";

/**
 * Escudo de la selección nacional (public/crests/national/<iso>-<gender>.png,
 * `pnpm data:national-crests`). Sin escudo (o si la imagen falla), la bandera.
 */
const NationalCrest = ({ iso, gender = "men", size = 24, title }) => {
  const [broken, setBroken] = useState(false);
  const crest = nationalCrestOf(iso, gender);
  if (crest && !broken) {
    return (
      <img
        src={nationalCrestUrl(iso, gender)}
        alt=""
        title={title}
        loading="lazy"
        onError={() => setBroken(true)}
        style={{ width: size, height: size, objectFit: "contain", flexShrink: 0, verticalAlign: "middle" }}
      />
    );
  }
  return (
    <span style={{ width: size, height: size, display: "inline-flex", alignItems: "center", justifyContent: "center", flexShrink: 0, verticalAlign: "middle" }}>
      <img src={flagUrl(iso)} alt="" title={title} style={{ width: size, height: Math.round(size * 2 / 3), objectFit: "cover", borderRadius: 2 }} />
    </span>
  );
};

NationalCrest.propTypes = { iso: PropTypes.string.isRequired, gender: PropTypes.oneOf(["men", "women"]), size: PropTypes.number, title: PropTypes.string };

export default NationalCrest;
