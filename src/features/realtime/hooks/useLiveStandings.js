import { useEffect, useRef, useState } from "react";

/**
 * FAS-024 — Simula la actualización en tiempo real de una tabla de posiciones.
 * Cada intervalo suma puntos a un equipo al azar, reordena la tabla y marca la
 * fila cambiada para poder resaltarla en la UI. Todo mock; en producción los
 * cambios llegarían por subscription y solo habría que aplicar el nuevo read
 * model recibido.
 *
 * @param {Array} initial filas de standings (con `name` y `pts`).
 * @returns {{ rows: Array, changed: string|null }} filas vivas y nombre del
 *   equipo actualizado recientemente (para el resaltado).
 */
export function useLiveStandings(initial, { intervalMs = 5000, enabled = true } = {}) {
  const [rows, setRows] = useState(initial);
  const [changed, setChanged] = useState(null);
  const clearRef = useRef(null);

  useEffect(() => {
    if (!enabled) return undefined;
    const t = setInterval(() => {
      let touched = null;
      setRows((cur) => {
        const next = cur.map((r) => ({ ...r }));
        const i = Math.floor(Math.random() * next.length);
        next[i].pts += Math.random() > 0.5 ? 3 : 1;
        touched = next[i].name;
        next.sort((a, b) => b.pts - a.pts);
        next.forEach((r, idx) => { r.pos = idx + 1; });
        return next;
      });
      setChanged(touched);
      clearTimeout(clearRef.current);
      clearRef.current = setTimeout(() => setChanged(null), 2500);
    }, intervalMs);

    return () => { clearInterval(t); clearTimeout(clearRef.current); };
  }, [intervalMs, enabled]);

  return { rows, changed };
}
