import { useState } from "react";
import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { CardBody, CardHead } from "../../../components/atoms/Card";
import DashField from "../../dashboard/components/DashField";
import DashAction from "../../dashboard/components/DashAction";
import {
  useRoles,
  useAssignRole,
  useAdminCreateUser,
  useAdminUpdateUser,
  useRemoveRole,
  useUserEditorAccess,
} from "../../auth/hooks/useAuthApi";
import { userExistsByEmail } from "../../auth/api/authApi";
import { useCountries } from "../../countries/hooks/useCountries";
import { useCompetitions } from "../../competitions/hooks/useCompetitions";

const PERMISSION = "roles:assign";
const PROFILE_FIELDS = [
  ["firstName", "First name", { maxLength: 75 }],
  ["lastName", "Last name", { maxLength: 75 }],
  ["phone", "Phone", { maxLength: 20, placeholder: "+57…" }],
  ["city", "City", { maxLength: 50 }],
];
const EDITOR_SCOPE_BY_ROLE = {
  EDITOR_COUNTRY: "COUNTRY",
  EDITOR_LEAGUE: "LEAGUE",
};
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/**
 * Formulario único de alta/edición de acceso (FP-69).
 *
 * En modo creación pide contraseña, rol y scope opcional; en modo edición
 * precarga email, rol y scope del usuario y solo cambia la contraseña si se
 * escribe una nueva. El país siempre se elige en un SELECT.
 */
const RoleAssignment = ({ user, onClose }) => {
  const { t } = useTranslation();
  const editing = Boolean(user?.id);
  const roles = useRoles();
  const countries = useCountries({ page: 1, limit: 300 });
  const competitions = useCompetitions({ page: 1, limit: 200 });
  const access = useUserEditorAccess(user?.id);
  const assign = useAssignRole();
  const create = useAdminCreateUser();
  const update = useAdminUpdateUser();
  const remove = useRemoveRole();
  const [result, setResult] = useState(null); // { ok, text }
  const [exists, setExists] = useState(editing);
  const [showRoleTools, setShowRoleTools] = useState(false);


  const assigned = access.data?.scopes?.[0];
  const defaultRole = editing
    ? access.data?.roles?.[0] ?? ""
    : "";
  const defaultCountry = editing
    ? assigned?.scopeType === "COUNTRY"
      ? assigned.countryCode ?? ""
      : ""
    : "";
  const defaultCompetition = editing
    ? assigned?.scopeType === "LEAGUE"
      ? assigned.competitionId ?? ""
      : ""
    : "";

  const { register, handleSubmit, getValues, watch, formState: { errors } } = useForm({
    values: {
      email: editing ? access.data?.email ?? user?.email ?? "" : "",
      roleCode: defaultRole,
      password: "",
      firstName: "",
      lastName: "",
      phone: "",
      city: "",
      country: defaultCountry,
      competitionId: defaultCompetition,
    },
  });

  const roleCode = watch("roleCode");
  const scopeType = EDITOR_SCOPE_BY_ROLE[roleCode];
  const busy = assign.isPending || create.isPending || update.isPending || remove.isPending;

  const clean = (values) =>
    Object.fromEntries(
      Object.entries(values)
        .map(([k, v]) => [k, typeof v === "string" ? v.trim() : v])
        .filter(([, v]) => v !== ""),
    );

  const countryOptions = (countries.data?.items ?? [])
    .filter((c) => /^[A-Za-z]{2}$/.test(c.isoCode ?? ""))
    .map((c) => ({ value: c.isoCode.toUpperCase(), label: `${c.name} (${c.isoCode.toUpperCase()})` }))
    .sort((a, b) => a.label.localeCompare(b.label));
  const competitionOptions = (competitions.data?.items ?? [])
    .map((c) => ({ value: c.id, label: c.name }))
    .sort((a, b) => a.label.localeCompare(b.label));

  const submit = handleSubmit(async (values) => {
    setResult(null);
    const input = clean(values);
    if (scopeType === "COUNTRY") input.countryCode = (input.country ?? "").toUpperCase();
    delete input.country;
    if (scopeType === "LEAGUE" && !UUID_RE.test(input.competitionId ?? "")) {
      setResult({ ok: false, text: t("editorAccess.invalidCompetition", "Competition ID must be a UUID.") });
      return;
    }
    try {
      const ok = editing
        ? await update.mutateAsync({
            userId: user.id,
            password: input.password || undefined,
            roleCode: input.roleCode,
            scopeType,
            countryCode: scopeType === "COUNTRY" ? input.countryCode : undefined,
            competitionId: scopeType === "LEAGUE" ? input.competitionId : undefined,
          })
        : await create.mutateAsync({
            email: input.email,
            password: input.password,
            roleCode: input.roleCode,
            firstName: input.firstName,
            lastName: input.lastName,
            phone: input.phone,
            scopeType,
            countryCode: scopeType === "COUNTRY" ? input.countryCode : undefined,
            competitionId: scopeType === "LEAGUE" ? input.competitionId : undefined,
          });
      setResult({
        ok,
        text: ok
          ? editing
            ? t("admin.userUpdated", "User updated.")
            : t("admin.userCreated", "User created with password and access assigned.")
          : t("admin.userCreateFailed", "The API did not save the user."),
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

  return (
    <>
      <CardHead title={editing
        ? t("admin.editUser", "Edit user")
        : t("admin.roleAssignment", "Create and grant access")} />
      <CardBody>
        <form className="dash-form" noValidate onSubmit={submit}>
          <DashField label="Email" error={errors.email?.message}>
            <input
              id="role-assignment-email"
              type="email"
              className="dash-input"
              placeholder="user@example.com"
              disabled={editing}
              {...register("email", { required: "Email is required", onBlur: checkEmail })}
            />
          </DashField>
          <DashField label={t("auth.password", "Password")} error={errors.password?.message}>
            <input
              type="password"
              className="dash-input"
              autoComplete="new-password"
              placeholder={editing ? t("admin.passwordKeep", "Leave blank to keep it") : ""}
              {...register("password", {
                minLength: { value: 8, message: "Min 8 characters" },
                required: editing ? false : "Password is required",
              })}
            />
          </DashField>
          <DashField label="Role" error={errors.roleCode?.message}>
            <select className="dash-select" {...register("roleCode", { required: "Role is required" })}>
              <option value="" disabled>{roles.isLoading ? "Loading…" : "Select a role"}</option>
              {(roles.data ?? []).map((r) => <option key={r.code} value={r.code}>{r.name} ({r.code})</option>)}
            </select>
          </DashField>
          {!editing && PROFILE_FIELDS.map(([name, label, attrs]) => (
            <DashField key={name} label={label}>
              <input className="dash-input" {...attrs} {...register(name, {
                maxLength: attrs?.maxLength ? { value: attrs.maxLength, message: `Max ${attrs.maxLength} characters` } : undefined,
              })} />
            </DashField>
          ))}
          {scopeType !== "LEAGUE" && (
            <DashField label={scopeType === "COUNTRY"
              ? t("editorAccess.countryIso", "Country (ISO alpha-2)")
              : t("admin.countryNewAccounts", "Country (new accounts)")}>
              <select className="dash-select" {...register("country")}>
                <option value="">
                  {countries.isLoading ? "Loading countries…" : "Select a country"}
                </option>
                {countryOptions.map((country) => (
                  <option key={country.value} value={country.value}>{country.label}</option>
                ))}
              </select>
            </DashField>
          )}
          {scopeType === "LEAGUE" && (
            <DashField label={t("editorAccess.competition", "Competition")}>
              <select className="dash-select" {...register("competitionId")}>
                <option value="">
                  {competitions.isLoading ? "Loading competitions…" : "Select a competition"}
                </option>
                {competitionOptions.map((c) => (
                  <option key={c.value} value={c.value}>{c.label}</option>
                ))}
              </select>
            </DashField>
          )}
          <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
            <DashAction type="submit" permission={PERMISSION} disabled={busy}>
              {editing ? t("actions.saveChanges", "Save changes") : t("actions.createUser", "Create user")}
            </DashAction>
            {editing && (
              <button
                type="button"
                className="dash-btn dash-btn-o text-sm"
                onClick={() => setShowRoleTools((value) => !value)}
              >
                {t("actions.role", "Role")}
              </button>
            )}
            {exists !== null && !editing && (
              <span style={{ fontSize: 12, color: exists ? "var(--green)" : "var(--gold)" }}>
                {exists ? "Existing account" : "New account — it will be created"}
              </span>
            )}
          </div>
          {editing && showRoleTools && (
            <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
              <DashAction type="button" permission={PERMISSION} onClick={() => {
                const email = getValues("email");
                if (!email) return;
                void assign.mutateAsync({ email, roleCode: getValues("roleCode") });
              }}>
                {t("actions.assignRole", "Assign role")}
              </DashAction>
              <DashAction type="button" permission={PERMISSION} variant="r" onClick={() => {
                const email = getValues("email");
                if (!email) return;
                void remove.mutateAsync({ email, roleCode: getValues("roleCode") });
              }}>
                {t("actions.removeRole", "Remove role")}
              </DashAction>
            </div>
          )}
          {scopeType && (
            <p style={{ marginTop: 8, fontSize: 12, color: "var(--text3)" }}>
              {scopeType === "COUNTRY"
                ? t("admin.scopeCountryHint", "Creating/saving this user assigns EDITOR_COUNTRY and the selected country.")
                : t("admin.scopeLeagueHint", "Creating/saving this user assigns EDITOR_LEAGUE and the selected competition.")}
            </p>
          )}
        </form>
        {result && (
          <div role="alert" style={{ marginTop: 12, padding: "9px 12px", borderRadius: 6, fontSize: 12, background: result.ok ? "rgba(0,212,106,.1)" : "rgba(230,57,70,.1)", color: result.ok ? "var(--green)" : "var(--red)" }}>
            {result.text}
          </div>
        )}
        {onClose && (
          <div style={{ marginTop: 12, textAlign: "right" }}>
            <button type="button" className="dash-btn dash-btn-o text-sm" onClick={onClose}>
              {t("common.close", "Close")}
            </button>
          </div>
        )}
      </CardBody>
    </>
  );
};

export default RoleAssignment;
