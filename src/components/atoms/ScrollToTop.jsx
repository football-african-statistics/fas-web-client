import { useEffect, useLayoutEffect, useRef } from "react";
import { useLocation, useNavigationType } from "react-router-dom";

/** Posición de scroll de cada entrada del historial (por `location.key`), en esta pestaña. */
const positions = new Map();
const MAX_WAIT_MS = 1500;

/**
 * Al abrir otra página, vuelve arriba (donde están "← Volver" y las migas). No lo
 * hace al cambiar solo la query (pestañas `?tab=`) ni si el enlace lleva `#ancla`.
 *
 * Al volver atrás o adelante (POP) recupera la posición en la que estaba esa
 * página. El navegador lo intenta solo, pero las listas largas (jugadores,
 * valor de mercado…) se pintan un instante después y se quedaba a medias: aquí
 * se espera a que la página tenga altura suficiente (hasta 1,5 s).
 */
const ScrollToTop = () => {
  const { pathname, hash, key } = useLocation();
  const type = useNavigationType();

  // La restauración del navegador se desactiva: la hace este componente.
  useLayoutEffect(() => {
    if ("scrollRestoration" in window.history) window.history.scrollRestoration = "manual";
  }, []);

  // Guarda la posición de la entrada actual justo antes de salir de ella: al pulsar
  // (enlace o botón), con Intro o con «Atrás»/«Adelante». No con el evento scroll:
  // al cambiar de página la nueva, más corta, recorta el scroll y se guardaría mal.
  const keyRef = useRef(key);
  useLayoutEffect(() => { keyRef.current = key; }, [key]);
  useEffect(() => {
    const save = () => positions.set(keyRef.current, window.scrollY);
    const onKey = (e) => { if (e.key === "Enter") save(); };
    document.addEventListener("click", save, true);
    document.addEventListener("keydown", onKey, true);
    window.addEventListener("popstate", save, true);
    return () => {
      document.removeEventListener("click", save, true);
      document.removeEventListener("keydown", onKey, true);
      window.removeEventListener("popstate", save, true);
    };
  }, []);

  useEffect(() => {
    if (type !== "POP") {
      if (!hash) window.scrollTo(0, 0);
      return undefined;
    }
    const y = positions.get(key);
    if (!y) return undefined;
    const start = Date.now();
    let frame;
    const restore = () => {
      const fits = document.documentElement.scrollHeight - window.innerHeight >= y;
      window.scrollTo(0, y);
      if (!fits && Date.now() - start < MAX_WAIT_MS) frame = requestAnimationFrame(restore);
    };
    restore();
    return () => cancelAnimationFrame(frame);
  }, [pathname]); // eslint-disable-line react-hooks/exhaustive-deps -- solo al cambiar de página

  return null;
};

export default ScrollToTop;
