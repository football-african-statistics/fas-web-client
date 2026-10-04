import { useState } from "react";
import { Card, CardBody } from "../../../components/atoms/Card";
import Badge from "../../../components/atoms/Badge";
import DashInfoRow from "../../dashboard/components/DashInfoRow";
import { useRoles, usePermissions } from "../../auth/hooks/useAuthApi";

/**
 * Roles reales de la plataforma (roles) y los permisos de cada uno
 * (rolePermissions). Al elegir un rol se listan sus códigos de permiso.
 */
const RolesCatalog = () => {
  const roles = useRoles();
  const [selected, setSelected] = useState(null);
  const permissions = usePermissions(selected);

  if (roles.isLoading) return <Card><CardBody><div className="dash-empty">Loading…</div></CardBody></Card>;
  if (roles.isError) return <Card><CardBody><div className="dash-empty" style={{ color: "var(--red)" }}>{roles.error?.message}</div></CardBody></Card>;

  return (
    <Card><CardBody>
      {(roles.data ?? []).map((r) => (
        <div key={r.code}>
          <DashInfoRow label={`${r.name} (${r.code})`}>
            <button type="button" className="dash-btn dash-btn-o" onClick={() => setSelected(selected === r.code ? null : r.code)}>
              {selected === r.code ? "Hide permissions" : "Permissions"}
            </button>
          </DashInfoRow>
          {selected === r.code && (
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6, padding: "8px 0 12px" }}>
              {permissions.isLoading && <span className="dash-empty">Loading…</span>}
              {(permissions.data ?? []).map((p) => <Badge key={p} variant="blue">{p}</Badge>)}
              {!permissions.isLoading && (permissions.data ?? []).length === 0 && <span className="dash-empty">No permissions.</span>}
            </div>
          )}
        </div>
      ))}
    </CardBody></Card>
  );
};

export default RolesCatalog;
