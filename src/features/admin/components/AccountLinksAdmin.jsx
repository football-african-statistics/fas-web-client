import { useState } from "react";
import { useTranslation } from "react-i18next";
import DashSection from "../../dashboard/components/DashSection";
import DashField from "../../dashboard/components/DashField";
import DashAction from "../../dashboard/components/DashAction";
import { Card, CardBody } from "../../../components/atoms/Card";
import { useUsers } from "../../auth/hooks/useAuthApi";
import { useTeams, useLinkTeamUser } from "../../teams/hooks/useTeams";
import { usePlayers, useLinkPlayerUser } from "../../players/hooks/usePlayers";
import { useCoaches, useLinkCoachUser } from "../../coaching/hooks/useCoaching";
import { useReferees, useLinkRefereeUser } from "../../officials/hooks/useOfficials";
import { getIdToken } from "../../../lib/authToken";
import { fullName } from "../../../lib/entityFormat";

// Account Links is an infrastructure-level account/profile operation, not an
// editorial-scope operation. The backend restricts the underlying mutations
// to SUPER_ADMIN (ADMIN may also link team/player where explicitly allowed).
const PERMISSION = "platform:configure";

/**
 * Vínculo cuenta ↔ ficha (teamLinkUser / playerLinkUser / coachLinkUser /
 * refereeLinkUser). Una cuenta vinculada ve su ficha real en "Mi Panel"
 * (myTeams / myPlayer / myCoach / myReferee). Se elige el tipo de ficha, la
 * ficha y la cuenta; la tabla lista las fichas de ese tipo ya vinculadas.
 */
const AccountLinksAdmin = () => {
  const { t } = useTranslation();
  const live = Boolean(getIdToken());
  const [kind, setKind] = useState("player");
  const [entityId, setEntityId] = useState("");
  const [userId, setUserId] = useState("");
  const [result, setResult] = useState(null); // { ok, text }

  const users = useUsers({ page: 1, limit: 500, enabled: live });
  const teams = useTeams({ page: 1, limit: 500 });
  const players = usePlayers({ page: 1, limit: 1000 });
  const coaches = useCoaches({ page: 1, limit: 500 });
  const referees = useReferees({ page: 1, limit: 500 });
  const linkTeam = useLinkTeamUser();
  const linkPlayer = useLinkPlayerUser();
  const linkCoach = useLinkCoachUser();
  const linkReferee = useLinkRefereeUser();

  const KINDS = {
    team: { label: "Team (club / national team)", rows: teams.data?.items ?? [], name: (r) => r.name, link: (id, uid) => linkTeam.mutateAsync({ teamId: id, userId: uid }) },
    player: { label: "Player", rows: players.data?.items ?? [], name: fullName, link: (id, uid) => linkPlayer.mutateAsync({ playerId: id, userId: uid }) },
    coach: { label: "Coach", rows: coaches.data?.items ?? [], name: fullName, link: (id, uid) => linkCoach.mutateAsync({ coachId: id, userId: uid }) },
    referee: { label: "Referee", rows: referees.data?.items ?? [], name: fullName, link: (id, uid) => linkReferee.mutateAsync({ refereeId: id, userId: uid }) },
  };
  const current = KINDS[kind];
  const accounts = users.data?.items ?? [];
  const emailOf = (uid) => accounts.find((u) => u.id === uid)?.email ?? uid;
  const linked = current.rows.filter((r) => r.userId);
  const busy = linkTeam.isPending || linkPlayer.isPending || linkCoach.isPending || linkReferee.isPending;

  const run = async (id, uid) => {
    setResult(null);
    const entity = current.rows.find((r) => r.id === id);
    try {
      await current.link(id, uid);
      setResult({ ok: true, text: uid ? `Linked ${current.name(entity)} to ${emailOf(uid)}.` : `Unlinked ${current.name(entity)}.` });
      if (uid) { setEntityId(""); setUserId(""); }
    } catch (e) {
      setResult({ ok: false, text: e.message });
    }
  };

  return (
    <DashSection
      id="accountLinks"
      title={t("sections.accountLinks")}
      icon="link"
      subtitle={t(
        "admin.accountLinksHint",
        "Account Links associates Cognito accounts with club, player, coach or referee profiles. It is not an editorial-scope assignment.",
      )}
    >
      <Card><CardBody>
        <div className="dash-form">
          <DashField label="Profile type">
            <select className="dash-select" aria-label="Profile type" value={kind} onChange={(e) => { setKind(e.target.value); setEntityId(""); }}>
              {Object.entries(KINDS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
            </select>
          </DashField>
          <DashField label="Profile">
            <select className="dash-select" aria-label="Profile" value={entityId} onChange={(e) => setEntityId(e.target.value)}>
              <option value="">Select a profile</option>
              {current.rows.map((r) => <option key={r.id} value={r.id}>{current.name(r)}{r.userId ? " · linked" : ""}</option>)}
            </select>
          </DashField>
          <DashField label="Account">
            {live ? (
              <select className="dash-select" aria-label="Account" value={userId} onChange={(e) => setUserId(e.target.value)}>
                <option value="">{users.isLoading ? "Loading…" : "Select an account"}</option>
                {accounts.map((u) => <option key={u.id} value={u.id}>{u.email}{u.roles.length ? ` (${u.roles.join(", ")})` : ""}</option>)}
              </select>
            ) : (
              <input className="dash-input" aria-label="Account" placeholder="Account user ID" value={userId} onChange={(e) => setUserId(e.target.value.trim())} />
            )}
          </DashField>
          <div>
            <DashAction type="button" permission={PERMISSION} disabled={busy || !entityId || !userId} onClick={() => run(entityId, userId)}>
              {t("actions.linkAccount", "Link account")}
            </DashAction>
          </div>
        </div>
        {result && (
          <div role="alert" style={{ marginTop: 12, padding: "9px 12px", borderRadius: 6, fontSize: 12, background: result.ok ? "rgba(0,212,106,.1)" : "rgba(230,57,70,.1)", color: result.ok ? "var(--green)" : "var(--red)" }}>
            {result.text}
          </div>
        )}
      </CardBody></Card>

      <Card style={{ overflowX: "auto" }}>
        {linked.length === 0 ? (
          <div className="dash-empty">No linked {current.label.toLowerCase()} profiles yet.</div>
        ) : (
          <table>
            <thead><tr><th>Profile</th><th>Account</th><th className="r">Actions</th></tr></thead>
            <tbody>
              {linked.map((r) => (
                <tr key={r.id}>
                  <td style={{ fontWeight: 700 }}>{current.name(r)}</td>
                  <td><span className="mn">{emailOf(r.userId)}</span></td>
                  <td className="r">
                    <DashAction permission={PERMISSION} variant="r" disabled={busy} onClick={() => run(r.id, null)}>{t("actions.unlink", "Unlink")}</DashAction>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
    </DashSection>
  );
};

export default AccountLinksAdmin;
