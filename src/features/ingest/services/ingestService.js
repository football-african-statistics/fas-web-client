/**
 * MOCK del pipeline de ingesta de datos. El backend de ingesta/OCR aún NO existe,
 * así que simulamos las dos fases del flujo real con latencia y progreso:
 *
 *   1. Escaneo antivirus (ClamAV)  — FAS-030
 *   2. Extracción (parser Excel / OCR de imagen o PDF) — FAS-014 / FAS-015
 *
 * Cuando el backend esté listo, sustituir `runIngest` por la llamada real (misma
 * forma: recibe { file, kind, onProgress } y resuelve con { rows, kind }), sin
 * tocar los componentes.
 *
 * Reglas mock para poder demostrar los estados de error: un archivo cuyo nombre
 * contenga "virus", "malware" o "trojan" es rechazado por el escaneo antivirus.
 * La extracción devuelve filas de ejemplo; en modo OCR cada fila trae un
 * `confidence` simulado para reproducir la revisión previa a confirmar.
 */
import { SAMPLE_MATCH_ROWS } from "../data/sampleRows";

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

/** Regla mock: detecta una "amenaza" por el nombre del archivo. */
export const isThreat = (fileName) => /virus|malware|trojan/i.test(fileName || "");

/** Sube el porcentaje de `from` a `to` en pasos, notificando por callback. */
async function ramp(from, to, step, delay, cb) {
  for (let p = from; p < to; p += step) {
    cb(Math.min(Math.round(p), to));
    await wait(delay);
  }
  cb(to);
}

const randConfidence = () => Math.round((0.72 + Math.random() * 0.27) * 100) / 100;

/**
 * Ejecuta la ingesta simulada.
 * @param {{ file: File, kind: "excel"|"ocr", onProgress?: (s:{phase:string,percent:number})=>void }} args
 * @returns {Promise<{ rows: object[], kind: string }>} filas extraídas listas para revisar.
 * @throws {Error} con code "threat" si el escaneo antivirus detecta una amenaza.
 */
export async function runIngest({ file, kind, onProgress }) {
  const name = file?.name || "file";

  // Fase 1 — escaneo antivirus (ClamAV)
  onProgress?.({ phase: "scanning", percent: 0 });
  await ramp(0, 40, 10, 110, (percent) => onProgress?.({ phase: "scanning", percent }));
  if (isThreat(name)) {
    const err = new Error(`Threat detected in "${name}" — file rejected by ClamAV.`);
    err.code = "threat";
    throw err;
  }

  // Fase 2 — extracción (parser Excel / OCR)
  onProgress?.({ phase: "extracting", percent: 40 });
  await ramp(40, 100, 8, 120, (percent) => onProgress?.({ phase: "extracting", percent }));

  const rows = SAMPLE_MATCH_ROWS.map((r) => ({
    ...r,
    confidence: kind === "ocr" ? randConfidence() : 1,
  }));
  return { rows, kind };
}
