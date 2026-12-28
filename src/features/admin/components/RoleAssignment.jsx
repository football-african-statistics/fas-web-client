import { useState } from "react";
import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { CardBody, CardHead } from "../../../components/atoms/Card";
import DashField from "../../dashboard/components/DashField";
import DashAction from "../../dashboard/components/DashAction";
import RoleSpecificFields from "./RoleSpecificFields";
import { roleAccessConfig } from "./roleAccessConfig";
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
import { useTeams, useLinkTeamUser } from "../../teams/hooks/useTeams";
import { usePlayers, useLinkPlayerUser } from "../../players/hooks/usePlayers";
import { useCoaches, useLinkCoachUser } from "../../coaching/hooks/useCoaching";
import { useReferees, useLinkRefereeUser } from "../../officials/hooks/useOfficials";

const PERMISSION = "roles:assign";
const PROFILE_FIELDS = [
  ["firstName", "First name", { maxLength: 75 }],
  ["lastName", "Last name", { maxLength: 75 }],
  ["phone", "Phone", { maxLength: 20, placeholder: "+57…" }],
  ["city", "City", { maxLength: 50 }],
];
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/**
 * Formulario único de alta/edición de acceso (FP-69).
 *
 * Los campos cambian según el rol: solo los editores piden país/competición;
 * club/coach/árbitro piden su ficha para vincularla; el resto ve identidad,
 * contraseña y rol. El país y la competición son selects, nunca UUID manual.
 */
const RoleAssignment = ({ user, onClose }) => {
  const { t } = useTranslation();
  const editing = Boolean(user?.id);
  const roles = useRoles();
  const countries = useCountries({ page: 1, limit: 300 });
  const competitions = useCompetitions({ page: 1, limit: 200 });
  const teams = useTeams({ page: 1, limit: 500 });
  const players = usePlayers({ page: 1, limit: 1000 });
  const coaches = useCoaches({ page: 1, limit: 500 });
  const referees = useReferees({ page: 1, limit: 500 });
  const access = useUserEditorAccess(user?.id);
  const assign = useAssignRole();
  const create = useAdminCreateUser();
  const update = useAdminUpdateUser();
  const remove = useRemoveRole();
  const linkTeam = useLinkTeamUser();
  const linkPlayer = useLinkPlayerUser();
  const linkCoach = useLinkCoachUser();
  const linkReferee = useLinkRefereeUser();
  const [result, setResult] = useState(null); // { ok, text }
  const [exists, setExists] = useState(editing);
  const [showRoleTools, setShowRoleTools] = useState(false);

  const assignedScope = access.data?.scopes?.[0];
  const defaultRole = editing ? access.data?.roles?.[0] ?? "" : "";
  const defaultCountry =
    assignedScope?.scopeType === "COUNTRY" ? assignedScope.countryCode ?? "" : "";
  const defaultCompetition =
    assignedScope?.scopeType === "LEAGUE" ? assignedScope.competitionId ?? "" : "";
  const linkKind = roleAccessConfig(defaultRole).link;
  const linkedEntity = linkKind
    ? (linkKind === "team"
      ? teams.data?.items
      : linkKind === "player"
        ? players.data?.items
        : linkKind === "coach"
          ? coaches.data?.items
          : referees.data?.items)?.find((row) => row.userId === user?.id)
    : null;

  const { register, handleSubmit, getValues, watch, setValue, formState: { errors } } = useForm({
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
      entityId: linkedEntity?.id ?? "",
    },
  });

  const roleCode = watch("roleCode");
  const config = roleAccessConfig(roleCode);
  const entityId = watch("entityId");
  const country = watch("country");
  const competitionId = watch("competitionId");
  const busy =
    assign.isPending || create.isPending || update.isPending || remove.isPending ||
    linkTeam.isPending || linkPlayer.isPending || linkCoach.isPending || linkReferee.isPending;

  const countryOptions = (countries.data?.items ?? [])
    .filter((c) => /^[A-Za-z]{2}$/.test(c.isoCode ?? ""))
    .map((c) => ({ value: c.isoCode.toUpperCase(), label: `${c.name} (${c.isoCode.toUpperCase()})` }))
    .sort((a, b) => a.label.localeCompare(b.label));
  const competitionOptions = (competitions.data?.items ?? [])
    .map((c) => ({ value: c.id, label: c.name }))
    .sort((a, b) => a.label.localeCompare(b.label));
  const entityData = {
    team: teams.data?.items ?? [],
    player: players.data?.items ?? [],
    coach: coaches.data?.items ?? [],
    referee: referees.data?.items ?? [],
  };
  const entitiesLoading =
    teams.isLoading || players.isLoading || coaches.isLoading || referees.isLoading;

  const submit = handleSubmit(async (values) => {
    setResult(null);
    const input = { ...values };
    delete input.entityId;
    delete input.country;
    if (config.scope === "COUNTRY") {
      input.countryCode = (values.country ?? "").toUpperCase();
      if (!/^[A-Z]{2}$/.test(input.countryCode)) {
        setResult({ ok: false, text: t("editorAccess.invalidCountry", "Select a country.") });
        return;
      }
    }
    if (config.scope === "LEAGUE") {
      if (!UUID_RE.test(values.competitionId ?? "")) {
        setResult({ ok: false, text: t("editorAccess.invalidCompetition", "Select a competition.") });
        return;
      }
      input.competitionId = values.competitionId;
    }
    if (config.link && !entityId) {
      setResult({ ok: false, text: t("admin.selectProfile", "Select a profile to link.") });
      return;
    }
    try {
      const created = editing ? null : await create.mutateAsync({
        email: input.email,
        password: input.password,
        roleCode: input.roleCode,
        firstName: input.firstName,
        lastName: input.lastName,
        phone: input.phone,
        scopeType: config.scope ?? undefined,
        countryCode: config.scope === "COUNTRY" ? input.countryCode : undefined,
        competitionId: config.scope === "LEAGUE" ? input.competitionId : undefined,
      });
      const saved = editing
        ? await update.mutateAsync({
            userId: user.id,
            password: input.password || undefined,
            roleCode: input.roleCode,
            scopeType: config.scope ?? undefined,
            countryCode: config.scope === "COUNTRY" ? input.countryCode : undefined,
            competitionId: config.scope === "LEAGUE" ? input.competitionId : undefined,
          })
        : created;
      if (!saved) throw new Error(t("admin.userCreateFailed", "The API did not save the user."));

      if (config.link) {
        const accountId = editing ? user.id : created?.id;
        if (!accountId) throw new Error(t("admin.userLinkMissing", "User saved, but the profile could not be linked."));
        if (config.link === "team") await linkTeam.mutateAsync({ teamId: entityId, userId: accountId });
        if (config.link === "player") await linkPlayer.mutateAsync({ playerId: entityId, userId: accountId });
        if (config.link === "coach") await linkCoach.mutateAsync({ coachId: entityId, userId: accountId });
        if (config.link === "referee") await linkReferee.mutateAsync({ refereeId: entityId, userId: accountId });
      }

      setResult({
        ok: true,
        text: editing
          ? t("admin.userUpdated", "User updated.")
          : t("admin.userCreated", "User created with password and access assigned."),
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
          <RoleSpecificFields
            roleCode={roleCode}
            value={{ countryCode: country, competitionId, entityId }}
            onChange={(patch) => {
              if (patch.countryCode !== undefined) setValue("country", patch.countryCode);
              if (patch.competitionId !== undefined) setValue("competitionId", patch.competitionId);
              if (patch.entityId !== undefined) setValue("entityId", patch.entityId);
            }}
            data={{
              countryOptions,
              competitionOptions,
              countries,
              competitions,
              entities: entityData,
              entitiesLoading,
            }}
            disabled={busy}
          />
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
