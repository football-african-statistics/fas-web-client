/**
 * Helpers de presentación para las entidades de la API (players/coaches/referees/
 * teams). Se usan al consumir la API real en las páginas públicas, que esperan
 * shapes/labels distintos a los que devuelve GraphQL.
 */

/** "firstName lastName" a partir de una entidad (recorta espacios sobrantes). */
export const fullName = (e) => `${e?.firstName ?? ""} ${e?.lastName ?? ""}`.trim();

/** Edad en años a partir de una fecha ISO (o null si no hay fecha válida). */
export const ageFromDob = (dob) => {
  if (!dob) return null;
  const d = new Date(dob);
  if (Number.isNaN(d.getTime())) return null;
  const now = new Date();
  let age = now.getFullYear() - d.getFullYear();
  const m = now.getMonth() - d.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < d.getDate())) age -= 1;
  return age;
};

/** Año (número) de una fecha ISO, o null. */
export const yearOf = (iso) => {
  if (!iso) return null;
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? null : d.getFullYear();
};

/**
 * Normaliza una posición libre ("Forward", "Central Midfielder", "GK"…) a uno de
 * los grupos GK/DEF/MID/FWD para agrupar plantillas.
 */
export const positionGroup = (position) => {
  const p = String(position ?? "").toLowerCase();
  if (/goal|keeper|\bgk\b|portero|gardien/.test(p)) return "GK";
  if (/def|back|\bcb\b|\brb\b|\blb\b|zaguero|defen/.test(p)) return "DEF";
  if (/mid|\bcm\b|\bdm\b|\bam\b|medio|milieu/.test(p)) return "MID";
  if (/for|str|wing|att|delan|avant|\bfw\b|\bst\b/.test(p)) return "FWD";
  return "MID";
};

/** Valor de mercado: 45000000 → "€45M"; 850000 → "€850K"; null → "—". */
export const formatValue = (v) => {
  if (v === null || v === undefined) return "—";
  if (v >= 1_000_000) return `€${Math.round(v / 100_000) / 10}M`;
  if (v >= 1_000) return `€${Math.round(v / 1_000)}K`;
  return `€${v}`;
};

/** ¿El teamGender corresponde a fútbol femenino? (tolerante a MALE/FEMALE/WOMEN…). */
export const isWomenGender = (gender) => /f|w/i.test(String(gender ?? "").trim().charAt(0));
