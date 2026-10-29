import { pitchDots, PITCH, rngOf } from "../../country/data/clubMatches";

/**
 * Mapa de calor generado de un jugador (ninguna fuente pública lo publica para
 * estas ligas): puntos de presencia alrededor de su puesto en el sistema del
 * club, con el reparto típico de su posición (portero en su área, laterales a
 * lo largo de la banda, delanteros hacia la portería rival). Determinista:
 * mismo jugador → mismo mapa. Más minutos → más puntos.
 * Devuelve [{ x, y }] en coordenadas del campo (PITCH).
 */
export const heatmapPoints = ({ formation, slot, pos, seed, minutes }) => {
  if (!minutes) return [];
  const r = rngOf(`heatmap:${seed}`);
  const gauss = () => Math.sqrt(-2 * Math.log(r() || 1e-9)) * Math.cos(2 * Math.PI * r());
  const home = pitchDots(formation)[slot] ?? { x: PITCH.W / 2, y: PITCH.H / 2 };
  const wide = home.y < 20 || home.y > PITCH.H - 20;
  const spread = {
    GK: { sx: 3, sy: 6, fwd: 1 },
    DF: { sx: wide ? 16 : 9, sy: wide ? 5 : 8, fwd: wide ? 12 : 4 },
    MF: { sx: 15, sy: wide ? 6 : 11, fwd: 5 },
    FW: { sx: 11, sy: wide ? 7 : 10, fwd: 6 },
  }[pos] ?? { sx: 14, sy: 10, fwd: 4 };
  const n = Math.max(24, Math.min(50, Math.round(minutes / 20)));
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  return Array.from({ length: n }, () => ({
    x: clamp(home.x + spread.fwd + gauss() * spread.sx, 2, PITCH.W - 2),
    y: clamp(home.y + gauss() * spread.sy, 2, PITCH.H - 2),
  }));
};

/**
 * Mapa de calor generado de un jugador en un partido: su zona en el sistema que
 * usó el club ese día, con un punto cada ~3 minutos jugados, más uno por cada
 * disparo cerca del área rival. Determinista por jugador y partido (`seed`).
 */
export const matchHeatmapPoints = ({ formation, slot, pos, seed, minutes, shots = 0 }) => {
  if (!minutes) return [];
  const n = Math.max(8, Math.round(minutes / 3));
  const r = rngOf(`heatmap-match:${seed}`);
  const gauss = () => Math.sqrt(-2 * Math.log(r() || 1e-9)) * Math.cos(2 * Math.PI * r());
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const zone = heatmapPoints({ formation, slot, pos, seed, minutes: 1000 }); // 50 puntos
  // puntos de su zona (la misma forma que el mapa de la temporada), remuestreados para este partido
  const pts = Array.from({ length: n }, () => {
    const p = zone[Math.floor(r() * zone.length)];
    return { x: clamp(p.x + gauss() * 3, 2, PITCH.W - 2), y: clamp(p.y + gauss() * 3, 2, PITCH.H - 2) };
  });
  for (let i = 0; i < shots; i++) pts.push({ x: clamp(PITCH.W - 14 + gauss() * 5, PITCH.W - 30, PITCH.W - 3), y: clamp(PITCH.H / 2 + gauss() * 9, 10, PITCH.H - 10) });
  return pts;
};
