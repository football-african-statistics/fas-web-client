import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Card, CardBody, CardHead } from "../../../components/atoms/Card";
import Badge from "../../../components/atoms/Badge";
import DashSection from "../../dashboard/components/DashSection";
import DashField from "../../dashboard/components/DashField";
import DashAction from "../../dashboard/components/DashAction";
import { useAuth } from "../../auth/hooks/useAuth";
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
 * Gestión del acceso editorial (FP-69): busca una cuenta, muestra sus roles y
 * scopes COUNTRY/LEAGUE y permite asignarlos o revocarlos. La asignación solo
 * está disponible para SUPER_ADMIN/ADMIN (permiso users:manage); el backend
 * además exige que el usuario tenga el rol EDITOR_COUNTRY/EDITOR_LEAGUE.
 */
const EditorAccessAdmin = () => {
  const { t } = useTranslation();
  const { role } = useAuth();
  const canMutate = roleHasPermission(role, MANAGE);

  const [search, setSearch] = useState("");
  const [userId, setUserId] = useState("");
  const [scopeType, setScopeType] = useState("COUNTRY");
  const [countryCode, setCountryCode] = useState("");
  const [competitionId, setCompetitionId] = useState("");
  const [editorRole, setEditorRole] = useState("EDITOR_COUNTRY");
  const [result, setResult] = useState(null); // { ok, text }

  const users = useUsers({ page: 1, limit: 100, email: search.trim() || undefined });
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

  // The backend rejects a scope whose role is not held by the user. Keep the
  // form aligned with the authoritative role set instead of offering an
  // option that can only fail.
  useEffect(() => {
    if (availableScopeTypes.length > 0 && !availableScopeTypes.includes(scopeType)) {
      setScopeType(availableScopeTypes[0]);
    }
  }, [availableScopeTypes, scopeType]);

  const submit = async (event) => {
    event.preventDefault();
    setResult(null);
    if (!userId) {
      setResult({ ok: false, text: t("editorAccess.selectUser", "Select a user first.") });
      return;
    }

    let input;
    if (scopeType === "COUNTRY") {
      const code = countryCode.trim().toUpperCase();
      if (!/^[A-Z]{2}$/.test(code)) {
        setResult({ ok: false, text: t("editorAccess.invalidCountry", "Country code must be ISO alpha-2 (e.g. MA).") });
        return;
      }
      input = { userId, scopeType, countryCode: code };
    } else {
      const id = competitionId.trim();
      if (!UUID_RE.test(id)) {
        setResult({ ok: false, text: t("editorAccess.invalidCompetition", "Competition ID must be a UUID.") });
        return;
      }
      input = { userId, scopeType, competitionId: id };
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
    <DashSection
      id="editor-access"
      title={t("sections.editorAccess", "Editor Access")}
      icon="🧭"
    >
      <Card>
        <CardHead title={t("editorAccess.findUser", "Find a user")} />
        <CardBody>
          <div className="dash-form">
            <DashField label={t("editorAccess.searchEmail", "Search by email")}>
              <input
                className="dash-input"
                type="search"
                value={search}
                placeholder="user@example.com"
                onChange={(e) => setSearch(e.target.value)}
              />
            </DashField>
            <DashField label={t("editorAccess.account", "Account")}>
              <select
                className="dash-select"
                aria-label={t("editorAccess.account", "Account")}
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
          </div>
          {users.isError && (
            <div role="alert" className="dash-empty" style={{ color: "var(--red)", marginTop: 12 }}>
              {users.error?.message}
            </div>
          )}
          {selected && (
            <div style={{ marginTop: 12, fontSize: 13, color: "var(--text2)" }}>
              <strong>{selected.email}</strong>
              <div style={{ display: "flex", gap: 4, flexWrap: "wrap", marginTop: 6 }}>
                {roles.map((r) => (
                  <Badge key={r} variant={r === "SUPER_ADMIN" ? "red" : "dim"}>{r}</Badge>
                ))}
              </div>
            </div>
          )}
        </CardBody>
      </Card>

      {userId && (
        <Card style={{ marginTop: 12 }}>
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
        <Card style={{ marginTop: 12 }}>
          <CardHead title={t("editorAccess.step1", "1. Assign the editorial role")} />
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
            <p style={{ marginTop: 10, fontSize: 12, color: "var(--text3)" }}>
              {t(
                "editorAccess.step1Hint",
                "The role is required before a country/league scope can be assigned. Removing the role also removes its scopes.",
              )}
            </p>
          </CardBody>
        </Card>
      )}

      {canMutate && userId && hasEditorRole && (
        <Card style={{ marginTop: 12 }}>
          <CardHead title={t("editorAccess.step2", "2. Assign the country/league scope")} />
          <CardBody>
            <form className="dash-form" onSubmit={submit} noValidate>
              <DashField label={t("editorAccess.scopeType", "Type")}>
                <select
                  className="dash-select"
                  value={scopeType}
                  onChange={(e) => setScopeType(e.target.value)}
                >
                  {availableScopeTypes.map((type) => <option key={type} value={type}>{type}</option>)}
                </select>
              </DashField>
              {scopeType === "COUNTRY" ? (
                <DashField label={t("editorAccess.countryIso", "Country (ISO alpha-2)")}>
                  <input
                    className="dash-input"
                    value={countryCode}
                    maxLength={2}
                    placeholder="MA"
                    onChange={(e) => setCountryCode(e.target.value)}
                  />
                </DashField>
              ) : (
                <DashField label={t("editorAccess.competitionUuid", "Competition (UUID)")}>
                  <input
                    className="dash-input"
                    value={competitionId}
                    placeholder="00000000-0000-0000-0000-000000000000"
                    onChange={(e) => setCompetitionId(e.target.value)}
                  />
                </DashField>
              )}
              <div>
                <DashAction type="submit" permission={MANAGE} disabled={busy}>
                  {t("editorAccess.assign", "Assign scope")}
                </DashAction>
              </div>
            </form>
            <p style={{ marginTop: 10, fontSize: 12, color: "var(--text3)" }}>
              {t(
                "editorAccess.roleHint",
                "The user must hold EDITOR_COUNTRY or EDITOR_LEAGUE before a scope can be assigned.",
              )}
            </p>
          </CardBody>
        </Card>
      )}

      {result && (
        <div
          role="alert"
          style={{
            marginTop: 12,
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
    </DashSection>
  );
};

export default EditorAccessAdmin;