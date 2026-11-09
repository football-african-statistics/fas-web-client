import { useId } from "react";
import PropTypes from "prop-types";
import { PitchBase } from "../../country/components/ClubHeader";

/** Campo con el mapa de calor de un jugador (puntos de playerHeatmap.js, difuminados). */
const HeatmapPitch = ({ points, width = 190, label }) => {
  const id = useId().replace(/:/g, "");
  return (
    <PitchBase width={width} label={label}>
      <defs>
        <filter id={`hm${id}`} x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="2.6" /></filter>
      </defs>
      <g filter={`url(#hm${id})`}>
        {points.map((p, i) => <circle key={`a${i}`} cx={p.x} cy={p.y} r="9" fill="#ffe14d" opacity=".2" />)}
        {points.map((p, i) => <circle key={`b${i}`} cx={p.x} cy={p.y} r="5.5" fill="#ff9d2e" opacity=".24" />)}
        {points.map((p, i) => <circle key={`c${i}`} cx={p.x} cy={p.y} r="3" fill="#e8382c" opacity=".3" />)}
      </g>
    </PitchBase>
  );
};

HeatmapPitch.propTypes = { points: PropTypes.arrayOf(PropTypes.shape({ x: PropTypes.number, y: PropTypes.number })).isRequired, width: PropTypes.number, label: PropTypes.string };

export default HeatmapPitch;
