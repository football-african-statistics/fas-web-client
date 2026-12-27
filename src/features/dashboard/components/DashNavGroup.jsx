import { useState } from "react";
import PropTypes from "prop-types";
import { NavLink, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ADMIN_BASE, sectionPath } from "../../admin/config/adminNav";
import Icon from "../../../components/atoms/Icon";

/**
 * Grupo de navegación desplegable (acordeón) del sidebar admin. Cada grupo
 * agrupa secciones; cada sección es una RUTA independiente que renderiza un
 * único CRUD (sin anclas de scroll).
 *
 * Se auto-expande cuando la ruta activa pertenece al grupo. Si el grupo no
 * declara `children`, es un enlace simple (p. ej. Ingest → su propia página).
 */
const DashNavGroup = ({ item }) => {
  const { t, i18n } = useTranslation();
  const { pathname } = useLocation();
  const groupBase = `${ADMIN_BASE}/${item.slug}`;
  const isActiveGroup = pathname === groupBase || pathname.startsWith(`${groupBase}/`);
  const [open, setOpen] = useState(isActiveGroup);

  const label = t(item.labelKey, item.fallback);

  // Sub-secciones ordenadas por su etiqueta traducida.
  const children = (item.children ?? [])
    .slice()
    .sort((a, b) =>
      t(a.labelKey, a.fallback).localeCompare(t(b.labelKey, b.fallback), i18n.language),
    );

  // Grupo sin sub-secciones: enlace plano a su ruta propia.
  if (!children.length) {
    return (
      <NavLink
        to={item.route ?? groupBase}
        className={({ isActive }) => `dash-nav-link ${isActive ? "active" : ""}`.trim()}
      >
        <span className="dash-nav-icon">
          {typeof item.icon === "string" ? <Icon name={item.icon} size={18} /> : item.icon}
        </span>
        {label}
      </NavLink>
    );
  }

  return (
    <div className={`dash-nav-group ${open ? "open" : ""}`}>
      <button
        type="button"
        className={`dash-nav-link dash-nav-group-head ${isActiveGroup ? "active" : ""}`.trim()}
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        <span className="dash-nav-icon">
          {typeof item.icon === "string" ? <Icon name={item.icon} size={18} /> : item.icon}
        </span>
        <span className="dash-nav-group-label">{label}</span>
        <span className="dash-nav-caret" aria-hidden="true">
          <Icon name={open ? "chevron-down" : "chevron-right"} size={14} />
        </span>
      </button>

      {open && (
        <div className="dash-nav-sub">
          {children.map((child) => (
            <NavLink
              key={child.slug}
              to={sectionPath(item.slug, child.slug)}
              className={({ isActive }) =>
                `dash-nav-link dash-nav-sublink ${isActive ? "active" : ""}`.trim()
              }
            >
              {t(child.labelKey, child.fallback)}
            </NavLink>
          ))}
        </div>
      )}
    </div>
  );
};

DashNavGroup.propTypes = {
  item: PropTypes.shape({
    id: PropTypes.string.isRequired,
    slug: PropTypes.string.isRequired,
    route: PropTypes.string,
    icon: PropTypes.node,
    labelKey: PropTypes.string.isRequired,
    fallback: PropTypes.string,
    children: PropTypes.arrayOf(
      PropTypes.shape({
        slug: PropTypes.string.isRequired,
        component: PropTypes.string.isRequired,
        labelKey: PropTypes.string.isRequired,
        fallback: PropTypes.string,
      }),
    ),
  }).isRequired,
};

export default DashNavGroup;
