import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Card, CardBody, CardHead } from "../../../components/atoms/Card";
import Badge from "../../../components/atoms/Badge";
import DashField from "../../dashboard/components/DashField";
import DashAction from "../../dashboard/components/DashAction";
import { useAuth } from "../../auth/hooks/useAuth";
import { useCountries } from "../../countries/hooks/useCountries";
import { useCompetitions } from "../../competitions/hooks/useCompetitions";
import { PERMISSIONS, roleHasPermission } from "../../auth/config/roles";
import {
  useUsers,
  useUserEditorAccess,
  useAssignEditorScope,
  useRevokeEditorScope,
  useAssignRole,
  useRemoveRole,
} from "../../auth/hooks/useAuthApi";
import { toDateTimeInput } from "../../../lib/dateTime";

const MANAGE = PERMISSIONS.USERS_MANAGE;
const SCOPE_TYPES = ["COUNTRY", "LEAGUE"];
const EDITOR_ROLES = [
  { code: "EDITOR_COUNTRY", scopeType: "COUNTRY", label: "Editor por país" },
  { code: "EDITOR_LEAGUE", scopeType: "LEAGUE", label: "Editor por liga" },
];
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/**
 * Gestión del acceso editorial (FP-69) integrada en Users: muestra roles y
 * scopes COUNTRY/LEAGUE del usuario seleccionado y permite asignarlos o
 * revocarlos. `initialUserId` precarga la cuenta al editarla.
 */
const EditorAccessAdmin = ({ initialUserId = "" }) => {
  const { t } = useTranslation();
  const { role } = useAuth();
  const canMutate = roleHasPermission(role, MANAGE);

  const [userId, setUserId] = useState(initialUserId);
  const [scopeType, setScopeType] = useState("");
  const [countryCode, setCountryCode] = useState("");
  const [competitionId, setCompetitionId] = useState("");
  const [editorRole, setEditorRole] = useState("EDITOR_COUNTRY");
  const [result, setResult] = useState(null); // { ok, text }

  const users = useUsers({ page: 1, limit: 200 });
  const countries = useCountries({ page: 1, limit: 300 });
  const competitions = useCompetitions({ page: 1, limit: 200 });
  const access = useUserEditorAccess(userId);
  const assign = useAssignEditorScope();
  const revoke = useRevokeEditorScope();
  const assignRole = useAssignRole();
  const removeRole = useRemoveRole();

  const accounts = useMemo(() => users.data?.items ?? [], [users.data]);
  const selected = accounts.find((u) => u.id === userId) ?? null;
  const scopes = access.data?.scopes ?? [];
  const roles = access.data?.roles ?? selected?.roles ?? [];
  const hasEditorRole = roles.some((r) => r === "EDITOR_COUNTRY" || r === "EDITOR_LEAGUE");
  const availableScopeTypes = useMemo(
    () => SCOPE_TYPES.filter((type) =>
      roles.includes(type === "COUNTRY" ? "EDITOR_COUNTRY" : "EDITOR_LEAGUE"),
    ),
    [roles],
  );
  const busy = assign.isPending || revoke.isPending || assignRole.isPending || removeRole.isPending;

  const countryOptions = (countries.data?.items ?? [])
    .filter((c) => /^[A-Za-z]{2}$/.test(c.isoCode ?? ""))
    .map((c) => ({ value: c.isoCode.toUpperCase(), label: `${c.name} (${c.isoCode.toUpperCase()})` }))
    .sort((a, b) => a.label.localeCompare(b.label));
  const competitionOptions = (competitions.data?.items ?? [])
    .map((c) => ({ value: c.id, label: c.name }))
    .sort((a, b) => a.label.localeCompare(b.label));

  // Default to the first scope allowed by the authoritative roles.
  const effectiveScopeType =
    scopeType && availableScopeTypes.includes(scopeType)
      ? scopeType
      : availableScopeTypes[0] ?? "COUNTRY";

  const submit = async (event) => {
    event.preventDefault();
    setResult(null);
    if (!userId) {
      setResult({ ok: false, text: t("editorAccess.selectUser", "Select a user first.") });
      return;
    }

    let input;
    if (effectiveScopeType === "COUNTRY") {
      const code = countryCode.trim().toUpperCase();
      if (!/^[A-Z]{2}$/.test(code)) {
        setResult({ ok: false, text: t("editorAccess.invalidCountry", "Country code must be ISO alpha-2 (e.g. MA).") });
        return;
      }
      input = { userId, scopeType: effectiveScopeType, countryCode: code };
    } else {
      const id = competitionId.trim();
      if (!UUID_RE.test(id)) {
        setResult({ ok: false, text: t("editorAccess.invalidCompetition", "Competition ID must be a UUID.") });
        return;
      }
      input = { userId, scopeType: effectiveScopeType, competitionId: id };
    }

    try {
      await assign.mutateAsync(input);
      setResult({ ok: true, text: t("editorAccess.assigned", "Scope assigned.") });
      setCountryCode("");
      setCompetitionId("");
    } catch (e) {
      setResult({ ok: false, text: e.message });
    }
  };

  const changeEditorRole = async (action) => {
    if (!selected?.email) {
      setResult({ ok: false, text: t("editorAccess.selectUser", "Select a user first.") });
      return;
    }
    setResult(null);
    try {
      const fn = action === "assign" ? assignRole : removeRole;
      await fn.mutateAsync({ email: selected.email, roleCode: editorRole });
      await access.refetch();
      setResult({
        ok: true,
        text: action === "assign"
          ? t("editorAccess.roleAssigned", "Role assigned. You can now add the matching scope.")
          : t("editorAccess.roleRevoked", "Role revoked; its scopes are removed."),
      });
    } catch (e) {
      const message = String(e.message || e);
      setResult({
        ok: false,
        text: /not found|does not exist/i.test(message)
          ? t(
              "editorAccess.userNotFound",
              "The account no longer exists or was not pre-registered. Create it from Users → Assign roles first.",
            )
          : message,
      });
    }
  };

  const revokeScope = async (scopeId) => {
    setResult(null);
    try {
      const ok = await revoke.mutateAsync({ userId, scopeId });
      setResult({
        ok,
        text: ok
          ? t("editorAccess.revoked", "Scope revoked.")
          : t("editorAccess.revokeFailed", "The API did not revoke the scope."),
      });
    } catch (e) {
      setResult({ ok: false, text: e.message });
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      <Card>
        <CardHead title={t("editorAccess.scopes", "Editorial access")} />
        <CardBody>
          <div className="dash-form">
            <DashField label={t("editorAccess.account", "Account")}>
              <select
                className="dash-select"
                value={userId}
                onChange={(e) => { setUserId(e.target.value); setResult(null); }}
              >
                <option value="">
                  {users.isLoading
                    ? t("common.loading", "Loading…")
                    : t("editorAccess.selectAccount", "Select an account")}
                </option>
                {accounts.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.email}{u.roles?.length ? ` (${u.roles.join(", ")})` : ""}
                  </option>
                ))}
              </select>
            </DashField>
            {selected && (
              <div style={{ fontSize: 13, color: "var(--text2)" }}>
                <strong>{selected.email}</strong>
                <div style={{ display: "flex", gap: 4, flexWrap: "wrap", marginTop: 6 }}>
                  {roles.map((r) => (
                    <Badge key={r} variant={r === "SUPER_ADMIN" ? "red" : "dim"}>{r}</Badge>
                  ))}
                </div>
              </div>
            )}
          </div>
          {users.isError && (
            <div role="alert" className="dash-empty" style={{ color: "var(--red)", marginTop: 12 }}>
              {users.error?.message}
            </div>
          )}
        </CardBody>
      </Card>

      {userId && (
        <Card>
          <CardHead title={t("editorAccess.scopes", "Assigned scopes")} />
          <CardBody>
            {access.isLoading ? (
              <div className="dash-empty">{t("common.loading", "Loading…")}</div>
            ) : access.isError ? (
              <div className="dash-empty" style={{ color: "var(--red)" }}>{access.error?.message}</div>
            ) : scopes.length === 0 ? (
              <div className="dash-empty">{t("editorAccess.noScopes", "No editorial scopes assigned.")}</div>
            ) : (
              <div style={{ overflowX: "auto" }}>
                <table style={{ minWidth: 680 }}>
                  <thead>
                    <tr>
                      <th>{t("editorAccess.scopeType", "Type")}</th>
                      <th>{t("editorAccess.country", "Country")}</th>
                      <th>{t("editorAccess.competition", "Competition")}</th>
                      <th>{t("editorAccess.assignedBy", "Assigned by")}</th>
                      <th>{t("editorAccess.assignedAt", "Assigned at")}</th>
                      {canMutate && <th className="r">{t("common.actions", "Actions")}</th>}
                    </tr>
                  </thead>
                  <tbody>
                    {scopes.map((scope) => (
                      <tr key={scope.id}>
                        <td><Badge variant={scope.scopeType === "COUNTRY" ? "blue" : "gold"}>{scope.scopeType}</Badge></td>
                        <td className="mn">{scope.countryCode ?? "—"}</td>
                        <td className="mn">{scope.competitionId ?? "—"}</td>
                        <td className="mn">{scope.assignedBy ?? "—"}</td>
                        <td className="mn">{scope.assignedAt ? toDateTimeInput(scope.assignedAt).replace("T", " ") : "—"}</td>
                        {canMutate && (
                          <td className="r">
                            <DashAction
                              permission={MANAGE}
                              variant="r"
                              disabled={busy}
                              onClick={() => revokeScope(scope.id)}
                            >
                              {t("actions.revoke", "Revoke")}
                            </DashAction>
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardBody>
        </Card>
      )}

      {canMutate && userId && (
        <Card>
          <CardHead title={t("editorAccess.step1", "Editorial role")} />
          <CardBody>
            <div className="dash-form">
              <DashField label={t("editorAccess.role", "Editorial role")}>
                <select
                  className="dash-select"
                  value={editorRole}
                  onChange={(e) => setEditorRole(e.target.value)}
                >
                  {EDITOR_ROLES.map((r) => (
                    <option key={r.code} value={r.code}>{r.label} ({r.code})</option>
                  ))}
                </select>
              </DashField>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <DashAction type="button" permission={MANAGE} disabled={busy} onClick={() => changeEditorRole("assign")}>
                  {t("editorAccess.assignRole", "Assign role")}
                </DashAction>
                <DashAction type="button" permission={MANAGE} variant="r" disabled={busy} onClick={() => changeEditorRole("remove")}>
                  {t("editorAccess.removeRole", "Remove role")}
                </DashAction>
              </div>
            </div>
          </CardBody>
        </Card>
      )}

      {canMutate && userId && hasEditorRole && (
        <Card>
          <CardHead title={t("editorAccess.step2", "Country/league scope")} />
          <CardBody>
            <form className="dash-form" onSubmit={submit} noValidate>
              <DashField label={t("editorAccess.scopeType", "Type")}>
                <select
                  className="dash-select"
                  value={effectiveScopeType}
                  onChange={(e) => setScopeType(e.target.value)}
                >
                  {availableScopeTypes.map((type) => <option key={type} value={type}>{type}</option>)}
                </select>
              </DashField>
              {effectiveScopeType === "COUNTRY" ? (
                <DashField label={t("editorAccess.countryIso", "Country (ISO alpha-2)")}>
                  <select
                    className="dash-select"
                    value={countryCode}
                    onChange={(e) => setCountryCode(e.target.value)}
                  >
                    <option value="">
                      {countries.isLoading ? "Loading countries…" : "Select a country"}
                    </option>
                    {countryOptions.map((country) => (
                      <option key={country.value} value={country.value}>{country.label}</option>
                    ))}
                  </select>
                </DashField>
              ) : (
                <DashField label={t("editorAccess.competition", "Competition")}>
                  <select
                    className="dash-select"
                    value={competitionId}
                    onChange={(e) => setCompetitionId(e.target.value)}
                  >
                    <option value="">
                      {competitions.isLoading ? "Loading competitions…" : "Select a competition"}
                    </option>
                    {competitionOptions.map((c) => (
                      <option key={c.value} value={c.value}>{c.label}</option>
                    ))}
                  </select>
                </DashField>
              )}
              <div>
                <DashAction type="submit" permission={MANAGE} disabled={busy}>
                  {t("editorAccess.assign", "Assign scope")}
                </DashAction>
              </div>
            </form>
          </CardBody>
        </Card>
      )}

      {result && (
        <div
          role="alert"
          style={{
            padding: "9px 12px",
            borderRadius: 6,
            fontSize: 12,
            background: result.ok ? "rgba(0,212,106,.1)" : "rgba(230,57,70,.1)",
            color: result.ok ? "var(--green)" : "var(--red)",
          }}
        >
          {result.text}
        </div>
      )}
    </div>
  );
};

export default EditorAccessAdmin;
