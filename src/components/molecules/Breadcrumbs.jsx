import { useContext, useLayoutEffect, useRef } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { crumbsFor, PageCrumbContext } from "../organisms/breadcrumbs";
import { useApiRegistryVersion } from "../../features/apiData/hooks/useApiRegistryVersion";

/**
 * Barra de navegación de cada página (salvo el inicio): botón "← Volver" y
 * migas de pan Inicio › sección › … › página actual (ver
 * organisms/breadcrumbs.js). Volver regresa a la página anterior; si se entró
 * directamente (enlace, recarga), sube al nivel anterior de las migas. Si las
 * migas no caben (móvil), se desplazan hasta el final para que se vea la
 * página actual; el botón queda fijo a la izquierda.
 */
const Breadcrumbs = () => {
  const location = useLocation();
  const { pathname, search } = location;
  const navigate = useNavigate();
  const { t, i18n } = useTranslation();
  const { crumb } = useContext(PageCrumbContext);
  // Ligas y clubes de la API: se repinta cuando se cargan (leaguesFor / findClub).
  useApiRegistryVersion();
  const crumbs = crumbsFor(pathname, search, { t, lang: i18n.language, pageLabel: crumb?.path === pathname ? crumb.label : null });
  const ref = useRef(null);
  const key = crumbs.map((c) => c.label).join("|");
  useLayoutEffect(() => {
    const el = ref.current;
    if (el) el.scrollLeft = document.dir === "rtl" ? -el.scrollWidth : el.scrollWidth;
  }, [key]);
  if (crumbs.length < 2) return null;
  const parent = crumbs.slice(0, -1).reverse().find((c) => c.to)?.to ?? "/";
  const goBack = () => (location.key !== "default" ? navigate(-1) : navigate(parent));
  return (
    <nav className="crumbs" aria-label={t("breadcrumb.label", "Breadcrumb")}>
      <div className="crumbs-in">
        <button type="button" className="crumbs-back" onClick={goBack}>← {t("breadcrumb.back", "Back")}</button>
        <ol ref={ref}>
          {crumbs.map((c, i) => {
            const last = i === crumbs.length - 1;
            return (
              <li key={`${i}-${c.label}`}>
                {c.to && !last ? <Link to={c.to}>{c.label}</Link> : <span aria-current={last ? "page" : undefined}>{c.label}</span>}
              </li>
            );
          })}
        </ol>
      </div>
    </nav>
  );
};

export default Breadcrumbs;
