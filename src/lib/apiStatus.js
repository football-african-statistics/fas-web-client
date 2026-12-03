/**
 * ¿Responde la API de FAS? graphqlClient lo informa en cada petición (red caída o
 * error 5xx = fallo; cualquier respuesta = bien) y ApiStatusBanner lo muestra.
 * Hacen falta `FAILURES_TO_REPORT` fallos seguidos para darla por caída: un corte
 * puntual de una sola petición no debe mostrar el aviso. Sin React: un valor y sus oyentes.
 */
const FAILURES_TO_REPORT = 2;
let available = true;
let failures = 0;
const listeners = new Set();

export const isApiAvailable = () => available;

export function reportApi(ok) {
  failures = ok ? 0 : failures + 1;
  const next = ok || failures < FAILURES_TO_REPORT ? (ok ? true : available) : false;
  if (next === available) return;
  available = next;
  listeners.forEach((fn) => fn(next));
}

export function onApiStatus(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
