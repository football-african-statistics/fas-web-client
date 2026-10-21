import { useEffect } from "react";
import { useLocation, useNavigationType } from "react-router-dom";

/**
 * Al abrir otra página, vuelve arriba (donde están "← Volver" y las migas).
 * No lo hace al volver atrás (POP: el navegador recupera la posición), al
 * cambiar solo la query (pestañas `?tab=`) ni si el enlace lleva `#ancla`.
 */
const ScrollToTop = () => {
  const { pathname, hash } = useLocation();
  const type = useNavigationType();
  useEffect(() => {
    if (type !== "POP" && !hash) window.scrollTo(0, 0);
  }, [pathname]); // eslint-disable-line react-hooks/exhaustive-deps -- solo al cambiar de página
  return null;
};

export default ScrollToTop;
