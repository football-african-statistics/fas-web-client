/**
 * Perfil de una entidad frente a su grupo (selecciones, academias…), con el
 * formato que dibuja ClubProfileStats: por métrica, valor, puesto (1 = mejor),
 * media y máximo del grupo y `score` 0-100 (posición entre el peor y el mejor).
 *
 * @param {object[]} group  entidades comparadas (incluida `me`)
 * @param {object}   me     la entidad del perfil
 * @param {{ key: string, better: "high"|"low", of: (x) => number|null }[]} metrics
 *   `of` devuelve null si el dato no existe (esa entidad no cuenta en la métrica).
 * @returns {{ played: number, clubs: number, metrics: object[] } | null}
 */
export const buildPerf = (group, me, metrics) => {
  const round1 = (v) => Math.round(v * 10) / 10;
  const rows = metrics.map((x) => {
    const v = x.of(me);
    if (v == null || Number.isNaN(v)) return null;
    const vals = group.map(x.of).filter((o) => o != null && !Number.isNaN(o));
    const better = (o) => (x.better === "high" ? o > v : o < v);
    const max = Math.max(...vals), min = Math.min(...vals);
    const pos = max - min ? (v - min) / (max - min) : 0.5;
    return {
      key: x.key,
      better: x.better,
      total: round1(v),
      avg: round1(v),
      rank: vals.filter(better).length + 1,
      leagueAvg: round1(vals.reduce((s, o) => s + o, 0) / vals.length),
      leagueMax: round1(max),
      score: Math.round(100 * (x.better === "high" ? pos : 1 - pos)),
    };
  }).filter(Boolean);
  return rows.length ? { played: group.length, clubs: group.length, metrics: rows } : null;
};
