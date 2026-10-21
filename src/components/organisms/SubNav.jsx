import { Link, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { NAV_SECTIONS, sectionOf, isItemActive } from "./navSections";

/**
 * Barra de sección: las opciones de la sección en la que se está (por
 * ejemplo, en Datos: Partidos · Estadísticas · Comparar · Valor de mercado ·
 * Traspasos). Fuera de las 5 secciones (inicio, soporte, membresía…) no se
 * muestra. La barra "Explorar" anterior está en legacy-nav/.
 */
const SubNav = () => {
  const { pathname, search } = useLocation();
  const { t } = useTranslation();
  const section = NAV_SECTIONS.find((s) => s.id === sectionOf(pathname));
  if (!section) return null;
  // Opciones: las propias de la barra (si la sección las define) o las del desplegable.
  const items = section.subnav ?? [...section.groups.flatMap((g) => g.items.filter((it) => it.to)), ...(section.footer ? [section.footer] : [])];
  if (!items.length) return null;
  // La opción activa: la que reconoce la página (`match`) o la más específica (la ruta más larga que coincide).
  const active = items.find((it) => it.match?.(pathname, search))
    ?? items.filter((it) => !it.match && isItemActive(it.to, pathname, search)).sort((a, b) => b.to.length - a.to.length)[0];

  return (
    <nav className="subnav" aria-label={t(section.labelKey)}>
      <div className="subnav-label">{t(section.labelKey)}</div>
      <div className="subnav-items">
        {items.map((it, i) => (
          <div key={it.to} style={{ display: "contents" }}>
            {i > 0 && <div className="subnav-divider" />}
            <div className="subnav-item">
              <Link to={it.to} className={`subnav-link ${it === active ? "active" : ""}`} aria-current={it === active ? "page" : undefined}>
                {t(it.labelKey)}
              </Link>
            </div>
          </div>
        ))}
      </div>
    </nav>
  );
};

export default SubNav;
