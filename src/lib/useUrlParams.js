import { useCallback, useEffect, useMemo, useRef } from "react";
import { useSearchParams } from "react-router-dom";

/**
 * Selecciones del usuario (filtros, temporada, pestaña, "ver más"…) guardadas en
 * la URL en vez de en el estado del componente. Así se conservan al volver con
 * «Atrás», al recargar y al compartir el enlace: un ojeador que filtra por
 * porteros, abre una ficha y vuelve encuentra la misma lista.
 *
 * `defaults`: { clave: valor por defecto } (string o número; define el tipo). El
 * valor por defecto no se escribe en la URL. Debe ser una constante del módulo.
 * Devuelve [valores, update(patch)]: `update` cambia varias claves de una vez y
 * reemplaza la entrada del historial (escribir en un buscador no llena «Atrás»).
 */
export function useUrlParams(defaults) {
  const [params, setParams] = useSearchParams();
  // Último cambio aún sin aplicar: React Router parte de los parámetros del último
  // render, así que dos cambios seguidos (p. ej. país y posición) se pisaban.
  const pending = useRef(null);
  useEffect(() => { pending.current = null; }, [params]);

  const values = useMemo(() => Object.fromEntries(Object.entries(defaults).map(([k, d]) => {
    const raw = params.get(k);
    if (raw == null || raw === "") return [k, d];
    if (typeof d === "number") {
      const n = Number(raw);
      return [k, Number.isFinite(n) && n > 0 ? n : d];
    }
    return [k, raw];
  })), [params, defaults]);

  const update = useCallback((patch) => {
    const next = new URLSearchParams(pending.current ?? params);
    for (const [k, v] of Object.entries(patch)) {
      if (v == null || v === "" || v === defaults[k]) next.delete(k);
      else next.set(k, String(v));
    }
    pending.current = next;
    setParams(next, { replace: true });
  }, [params, setParams, defaults]);

  return [values, update];
}
