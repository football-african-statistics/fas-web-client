/**
 * MOCK del recálculo de estadísticas (FAS-009). En producción esto dispara un
 * worker asíncrono que reconstruye los read models de MongoDB tras la emisión de
 * eventos. Aquí simulamos el proceso con progreso y un resultado determinista.
 * Cuando el backend exista, sustituir `recalcStats` por la llamada real (misma
 * forma: recibe { scope, onProgress } y resuelve con un resumen del trabajo).
 */
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const STEPS = [
  "Reading domain events…",
  "Rebuilding standings…",
  "Recomputing top scorers & minutes…",
  "Updating read models…",
];

/**
 * @param {{ scope: string, onProgress?: (s:{percent:number,step:string})=>void }} args
 * @returns {Promise<{ scope:string, models:number, finishedAt:string }>}
 */
export async function recalcStats({ scope, onProgress }) {
  for (let i = 0; i < STEPS.length; i++) {
    const percent = Math.round(((i + 1) / STEPS.length) * 100);
    onProgress?.({ percent, step: STEPS[i] });
    await wait(500);
  }
  return {
    scope,
    models: 3 + Math.floor(Math.random() * 6),
    finishedAt: new Date().toISOString(),
  };
}
