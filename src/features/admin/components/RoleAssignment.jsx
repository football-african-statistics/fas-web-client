import { useState } from "react";
import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { Card, CardBody, CardHead } from "../../../components/atoms/Card";
import DashField from "../../dashboard/components/DashField";
import DashAction from "../../dashboard/components/DashAction";
import { useRoles, useAssignRole, useRemoveRole } from "../../auth/hooks/useAuthApi";
import { userExistsByEmail } from "../../auth/api/authApi";

const PERMISSION = "roles:assign";
const PROFILE_FIELDS = [
  ["firstName", "First name"],
  ["lastName", "Last name"],
  ["phone", "Phone"],
  ["city", "City"],
  ["country", "Country"],
];

/**
 * Asignación de roles reales por email (assignRoleByEmail / removeRoleByEmail).
 * Las mutations son por email (el listado de cuentas está en UsersTable): se
 * comprueba si la cuenta existe (userExistsByEmail) y se asigna o quita el rol.
 * Si la cuenta no existe, el backend la crea con los datos de perfil.
 */
const RoleAssignment = () => {
  const { t } = useTranslation();
  const roles = useRoles();
  const assign = useAssignRole();
  const remove = useRemoveRole();
  const [result, setResult] = useState(null); // { ok: boolean, text: string }
  const [exists, setExists] = useState(null); // null | true | false
  const { register, handleSubmit, getValues, formState: { errors } } = useForm({
    defaultValues: { email: "", roleCode: "" },
  });

  const clean = (values) =>
    Object.fromEntries(Object.entries(values).map(([k, v]) => [k, typeof v === "string" ? v.trim() : v]).filter(([, v]) => v !== ""));

  const run = (action) => handleSubmit(async (values) => {
    setResult(null);
    const input = clean(values);
    try {
      const ok = action === "assign" ? await assign.mutateAsync(input) : await remove.mutateAsync(input);
      setResult({
        ok,
        text: ok
          ? `${action === "assign" ? "Assigned" : "Removed"} ${input.roleCode} ${action === "assign" ? "to" : "from"} ${input.email}.`
          : "The API did not apply the change.",
      });
    } catch (e) {
      setResult({ ok: false, text: e.message });
    }
  });

  const checkEmail = async () => {
    const email = getValues("email")?.trim();
    setExists(null);
    if (!email) return;
    try {
      setExists(await userExistsByEmail(email));
    } catch {
      setExists(null);
    }
  };

  const busy = assign.isPending || remove.isPending;

  return (
    <Card style={{ marginTop: 12 }}>
      <CardHead title={t("admin.roleAssignment", "Assign roles (live API)")} />
      <CardBody>
        <form className="dash-form" noValidate onSubmit={run("assign")}>
          <DashField label="Email" error={errors.email?.message}>
            <input
              type="email"
              className="dash-input"
              placeholder="user@example.com"
              {...register("email", { required: "Email is required", onBlur: checkEmail })}
            />
          </DashField>
          <DashField label="Role" error={errors.roleCode?.message}>
            <select className="dash-select" {...register("roleCode", { required: "Role is required" })}>
              <option value="" disabled>{roles.isLoading ? "Loading…" : "Select a role"}</option>
              {(roles.data ?? []).map((r) => <option key={r.code} value={r.code}>{r.name} ({r.code})</option>)}
            </select>
          </DashField>
          {PROFILE_FIELDS.map(([name, label]) => (
            <DashField key={name} label={`${label} (new accounts)`}>
              <input className="dash-input" {...register(name)} />
            </DashField>
          ))}
          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <DashAction type="button" permission={PERMISSION} onClick={run("assign")} disabled={busy}>{t("actions.assignRole", "Assign role")}</DashAction>
            <DashAction type="button" permission={PERMISSION} variant="r" onClick={run("remove")} disabled={busy}>{t("actions.removeRole", "Remove role")}</DashAction>
            {exists !== null && (
              <span style={{ fontSize: 12, color: exists ? "var(--green)" : "var(--gold)" }}>
                {exists ? "Existing account" : "New account — it will be created"}
              </span>
            )}
          </div>
        </form>
        {result && (
          <div role="alert" style={{ marginTop: 12, padding: "9px 12px", borderRadius: 6, fontSize: 12, background: result.ok ? "rgba(0,212,106,.1)" : "rgba(230,57,70,.1)", color: result.ok ? "var(--green)" : "var(--red)" }}>
            {result.text}
          </div>
        )}
      </CardBody>
    </Card>
  );
};

export default RoleAssignment;
