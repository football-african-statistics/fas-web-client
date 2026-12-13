import { createElement } from "react";
import { useParams, Navigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import DashboardTopbar from "../../dashboard/components/DashboardTopbar";
import { useAuth } from "../../auth/hooks/useAuth";
import { roleHasPermission } from "../../auth/config/roles";
import {
  ADMIN_BASE,
  groupBySlug,
  sectionPermission,
} from "../config/adminNav";
import { sectionComponent } from "../config/adminSections";

/**
 * Página genérica de sección admin. Resuelve, a partir de la ruta
 * `/internal/control/:group/:section`, el único CRUD a renderizar usando el
 * registro ADMIN_SECTIONS. Así cada sección es su propia pantalla sin duplicar
 * un archivo de página por cada CRUD.
 *
 * Barreras de acceso:
 *  - combinación grupo/sección inexistente → overview del panel;
 *  - grupo o sección cuyo permiso no tiene el rol actual → overview (o ruta
 *    pública si el grupo es completamente inaccesible).
 */
const AdminSectionPage = () => {
  const { t } = useTranslation();
  const { role } = useAuth();
  const { group: groupSlug, section: sectionSlug } = useParams();

  const group = groupBySlug(groupSlug);
  const child = group?.children?.find((c) => c.slug === sectionSlug);
  const section = child ? sectionComponent(child.component) : null;

  if (!group || !child || !section) {
    return <Navigate to={ADMIN_BASE} replace />;
  }

  const permission = sectionPermission(group, child);
  if (permission && !roleHasPermission(role, permission)) {
    // Nunca renderizar la sección: el rol vuelve al overview del panel, donde
    // solo verá los grupos/secciones que sí puede usar.
    return <Navigate to={ADMIN_BASE} replace />;
  }

  return (
    <>
      <DashboardTopbar
        title={t(child.labelKey, child.fallback)}
        subtitle={t(group.labelKey, group.fallback)}
      />
      {/* El componente ya existe en el registro; createElement evita el falso
          positivo de "componente creado en render" del linter. */}
      {createElement(section)}
    </>
  );
};

export default AdminSectionPage;