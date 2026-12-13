import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Card } from "../../../components/atoms/Card";
import Badge from "../../../components/atoms/Badge";
import DashAction from "../../dashboard/components/DashAction";
import Pagination from "../../../components/molecules/Pagination";
import AdminUserRow from "./AdminUserRow";
import { MOCK_USERS } from "../../auth/config/mockUsers";
import {
  useRoles,
  useUsers,
  useSuspendUser,
  useReactivateUser,
  useDeleteUser,
} from "../../auth/hooks/useAuthApi";
import { getIdToken } from "../../../lib/authToken";
import { toDateInput } from "../../../lib/dateTime";

const PAGE_SIZE = 25;

/**
 * Tabla de cuentas del admin. Con sesión de la API lista las cuentas reales
 * (`users`, filtrable por rol y email) con suspender / reactivar por email. La
 * API no devuelve el estado de la cuenta, así que se ofrecen ambas acciones.
 * Sin sesión de la API se muestran las cuentas de demostración (MOCK_USERS).
 */
const UsersTable = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const live = Boolean(getIdToken());
  const [role, setRole] = useState("");
  const [email, setEmail] = useState("");
  const [page, setPage] = useState(1);
  const [result, setResult] = useState(null); // { ok, text }
  const roles = useRoles();
  const users = useUsers({ page, limit: PAGE_SIZE, role: role || undefined, email: email.trim() || undefined, enabled: live });
  const suspend = useSuspendUser();
  const reactivate = useReactivateUser();
  const deleteUser = useDeleteUser();

  if (!live) {
    return (
      <Card style={{ overflowX: "auto" }}>
        <table style={{ minWidth: 640 }}>
          <thead>
            <tr><th>Account</th><th>Email</th><th>Role</th><th className="c">Status</th><th className="r">Actions</th></tr>
          </thead>
          <tbody>
            {MOCK_USERS.map((u) => (
              <AdminUserRow
                key={u.id}
                user={u}
                onSuspend={() => window.alert("Demo mode: sign in with the real API to suspend accounts.")}
                onDelete={() => window.alert("Demo mode: sign in with the real API to delete access.")}
              />
            ))}
          </tbody>
        </table>
      </Card>
    );
  }

  const run = async (action, address) => {
    if (action === "suspend" && !window.confirm(`Suspend ${address}? They will not be able to sign in.`)) return;
    if (
      action === "delete" &&
      !window.confirm(
        `Permanently delete ${address}? This removes the Cognito identity and local roles/scopes. The email can be registered again. Audit history is preserved.`,
      )
    ) return;
    setResult(null);
    try {
      if (action === "delete") {
        const ok = await deleteUser.mutateAsync(address);
        setResult({
          ok,
          text: ok
            ? `Deleted ${address}. The email can be registered again.`
            : "The API did not apply the change.",
        });
        return;
      }
      const done = action === "suspend" ? "Suspended" : "Reactivated";
      const ok = await (action === "suspend" ? suspend : reactivate).mutateAsync(address);
      setResult({ ok, text: ok ? `${done} ${address}.` : "The API did not apply the change." });
    } catch (e) {
      setResult({ ok: false, text: e.message });
    }
  };

  const data = users.data;
  const totalPages = data ? Math.max(1, Math.ceil(data.total / (data.limit || PAGE_SIZE))) : 1;
  const busy = suspend.isPending || reactivate.isPending || deleteUser.isPending;

  return (
    <>
      <div className="table-controls table-controls-top">
        <input
          className="dash-input"
          style={{ maxWidth: 260 }}
          aria-label="Filter by email"
          placeholder="Filter by email…"
          value={email}
          onChange={(e) => { setEmail(e.target.value); setPage(1); }}
        />
        <select className="dash-select" style={{ maxWidth: 220 }} aria-label="Filter by role" value={role} onChange={(e) => { setRole(e.target.value); setPage(1); }}>
          <option value="">All roles</option>
          {(roles.data ?? []).map((r) => <option key={r.code} value={r.code}>{r.name}</option>)}
        </select>
        {data && <span style={{ alignSelf: "center", fontSize: 12, color: "var(--text3)" }}>{data.total} account(s)</span>}
      </div>
      <Card style={{ overflowX: "auto" }}>
        {result && (
          <div role="alert" style={{ margin: "12px 12px 0", padding: "9px 12px", borderRadius: 6, fontSize: 12, background: result.ok ? "rgba(0,212,106,.1)" : "rgba(230,57,70,.1)", color: result.ok ? "var(--green)" : "var(--red)" }}>
            {result.text}
          </div>
        )}
      {users.isLoading ? (
        <div className="dash-empty">Loading…</div>
      ) : users.isError ? (
        <div className="dash-empty" style={{ color: "var(--red)" }}>{users.error?.message}</div>
      ) : (data?.items ?? []).length === 0 ? (
        <div className="dash-empty">No accounts match these filters.</div>
      ) : (
        <table style={{ minWidth: 640 }}>
          <thead>
            <tr><th>Email</th><th>Roles</th><th className="c">Created</th><th className="r">Actions</th></tr>
          </thead>
          <tbody>
            {data.items.map((u) => (
              <tr key={u.id}>
                <td><span className="mn">{u.email}</span></td>
                <td>
                  <span style={{ display: "inline-flex", gap: 4, flexWrap: "wrap" }}>
                    {u.roles.length ? u.roles.map((r) => <Badge key={r} variant={r === "SUPER_ADMIN" ? "red" : "dim"}>{r}</Badge>) : "—"}
                  </span>
                </td>
                <td className="c"><span className="mn">{toDateInput(u.createdAt)}</span></td>
                <td className="r" style={{ whiteSpace: "nowrap" }}>
                  <DashAction
                    permission="roles:assign"
                    variant="o"
                    disabled={busy}
                    onClick={() => navigate("/internal/control/users/editor-access")}
                  >
                    {t("actions.role", "Role")}
                  </DashAction>{" "}
                  <DashAction permission="users:manage" variant="o" disabled={busy} onClick={() => run("reactivate", u.email)}>{t("actions.reactivate", "Reactivate")}</DashAction>{" "}
                  <DashAction permission="users:manage" variant="r" disabled={busy} onClick={() => run("suspend", u.email)}>{t("actions.suspend")}</DashAction>{" "}
                  <DashAction permission="users:manage" variant="r" disabled={busy} onClick={() => run("delete", u.email)}>{t("actions.delete", "Delete")}</DashAction>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        )}
      </Card>
      {totalPages > 1 && (
        <div
          className="table-controls table-controls-bottom"
          style={{
            justifyContent: "flex-end",
            fontSize: 12,
            color: "var(--text2)",
          }}
        >
          <Pagination
            page={page}
            totalPages={totalPages}
            onPageChange={setPage}
            previousLabel="Prev"
            nextLabel="Next"
          />
          <span className="mn">
            {page} / {totalPages}
          </span>
        </div>
      )}
    </>
  );
};

export default UsersTable;
