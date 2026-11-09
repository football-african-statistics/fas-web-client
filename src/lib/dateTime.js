/**
 * Normaliza una fecha a ISO-8601 completo (con hora) para el scalar DateTime.
 * El backend rechaza "2000-01-01" (solo fecha); necesita "2000-01-01T00:00:00.000Z".
 * Acepta "YYYY-MM-DD", "YYYY-MM-DDTHH:mm" (input datetime-local), Date, o ISO ya
 * completo; devuelve undefined si es vacío.
 */
export function toDateTime(value) {
  if (!value) return undefined;
  if (value instanceof Date) return value.toISOString();
  const s = String(value).trim();
  if (!s) return undefined;
  /* Solo fecha (YYYY-MM-DD) → agregar hora UTC. */
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return `${s}T00:00:00.000Z`;
  /* Cualquier otra cosa: intentar parsear a Date; si falla, pasar tal cual. */
  const d = new Date(s);
  return Number.isNaN(d.getTime()) ? s : d.toISOString();
}

/**
 * Devuelve una copia de `input` con los campos `keys` normalizados con
 * toDateTime; los que quedan vacíos se eliminan (no se envían).
 */
export function normalizeDates(input, keys) {
  if (!input) return input;
  const out = { ...input };
  keys.forEach((key) => {
    if (out[key] === undefined) return;
    const v = toDateTime(out[key]);
    if (v === undefined) delete out[key];
    else out[key] = v;
  });
  return out;
}

/** ISO → "YYYY-MM-DD" (valor de <input type="date">). */
export const toDateInput = (iso) => (iso ? String(iso).slice(0, 10) : "");

/** ISO → "YYYY-MM-DDTHH:mm" en hora local (valor de <input type="datetime-local">). */
export const toDateTimeInput = (iso) => {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

/** ISO → "2026-05-18" y "18:00" (hora local) para mostrar en tarjetas de partido. */
export const splitDateTime = (iso) => {
  if (!iso) return { date: "", time: "" };
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return { date: "", time: "" };
  const pad = (n) => String(n).padStart(2, "0");
  return {
    date: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`,
    time: `${pad(d.getHours())}:${pad(d.getMinutes())}`,
  };
};

/**
 * Fecha "AAAA-MM-DD" como día/mes/año ("1988-12-17" → "17/12/1988"), igual en
 * todos los idiomas y sin desfase de zona horaria (se lee el texto, no un Date).
 * Si no es una fecha completa (p. ej. solo el año), se devuelve tal cual.
 */
export function formatDayMonthYear(value) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(value ?? ""));
  return m ? `${m[3]}/${m[2]}/${m[1]}` : value ?? null;
}
