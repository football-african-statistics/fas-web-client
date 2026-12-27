import { useState } from "react";
import PropTypes from "prop-types";
import { useSelector, useDispatch } from "react-redux";
import { useTranslation } from "react-i18next";
import DashboardTopbar from "../components/DashboardTopbar";
import DashSection from "../components/DashSection";
import DashStats from "../components/DashStats";
import DashAction from "../components/DashAction";
import DashInfoRow from "../components/DashInfoRow";
import DashField from "../components/DashField";
import EntityForm from "../components/EntityForm";
import EntityTable from "../components/EntityTable";
import { Card, CardBody } from "../../../components/atoms/Card";
import Badge from "../../../components/atoms/Badge";
import { useAuth } from "../../auth/hooks/useAuth";
import { selectAppointments, addAppointment, removeAppointment } from "../../../app/slices/dataSlice";
import {
  useReferees,
  useReferee,
  useRefereeMatchHistory,
  useRefereeEvaluations,
  useRefereeEvaluationSummary,
  useMyReferee,
} from "../../officials/hooks/useOfficials";
import { getLinkedRefereeId, setLinkedRefereeId, clearLinkedRefereeId } from "../../../lib/myRefereeLink";
import { getIdToken } from "../../../lib/authToken";
import { fullName } from "../../../lib/entityFormat";
import { formatDayMonthYear, splitDateTime } from "../../../lib/dateTime";

const fmt1 = (n) => (n === null || n === undefined ? "—" : Number(n).toFixed(1));

/** Selector para vincular la cuenta con su ficha real de árbitro. */
const LinkRefereeCard = ({ onLink }) => {
  const { t } = useTranslation();
  const referees = useReferees({ page: 1, limit: 300 });
  const [choice, setChoice] = useState("");
  const items = referees.data?.items ?? [];
  return (
    <div className="wrap" style={{ paddingBottom: 0 }}>
      <div className="dash-empty" style={{ border: "1px solid var(--gold-border)", background: "var(--gold-dim)", textAlign: "left" }}>
        <div style={{ marginBottom: 8 }}>{t("dash.referee.claimPrompt", "You haven't linked your real referee profile yet.")}</div>
        <div style={{ display: "flex", gap: 8, alignItems: "flex-end", flexWrap: "wrap" }}>
          <div style={{ minWidth: 240 }}>
            <DashField label={t("dash.referee.pick", "Referee")}>
              <select className="dash-select" aria-label="Referee" value={choice} onChange={(e) => setChoice(e.target.value)}>
                <option value="">{items.length ? "Select your profile" : "No referees registered yet"}</option>
                {items.map((r) => <option key={r.id} value={r.id}>{fullName(r)}{r.nationality ? ` (${r.nationality})` : ""}</option>)}
              </select>
            </DashField>
          </div>
          <button type="button" className="dash-btn dash-btn-g" disabled={!choice} onClick={() => onLink(choice)}>
            {t("dash.referee.link", "Use as my profile")}
          </button>
        </div>
      </div>
    </div>
  );
};

LinkRefereeCard.propTypes = { onLink: PropTypes.func.isRequired };

/**
 * Referee panel: availability, appointments (own match assignments), certs.
 *
 * API-first: la ficha es la vinculada por el admin (myReferee) o, si no hay, la
 * elegida en el cliente (myRefereeLink). Con ella, el perfil, las
 * designaciones (refereeMatchHistory, que carga el admin con refereeAssign) y
 * las evaluaciones vienen de la API. Si no, se ofrece vincularla y se mantienen
 * las designaciones de demostración (dataSlice).
 */
const RefereeDashboard = () => {
  const { t } = useTranslation();
  const { user } = useAuth();
  const dispatch = useDispatch();
  const myReferee = useMyReferee({ enabled: Boolean(getIdToken()) });
  const [localId, setLocalId] = useState(() => getLinkedRefereeId(user?.email));
  const serverLinked = Boolean(myReferee.data);
  const linkedId = myReferee.data?.id ?? localId;
  const referee = useReferee(serverLinked ? null : localId);
  const history = useRefereeMatchHistory(linkedId);
  const evaluations = useRefereeEvaluations(linkedId);
  const summary = useRefereeEvaluationSummary(linkedId);
  const appointments = useSelector(selectAppointments);
  const mine = appointments.filter((a) => a.refereeEmail === user?.email);

  const real = myReferee.data ?? referee.data;
  const link = (id) => { setLinkedRefereeId(user?.email, id); setLocalId(id); };
  const unlink = () => { clearLinkedRefereeId(user?.email); setLocalId(null); };

  const historyRows = (history.data ?? []).map((h) => {
    const { date } = splitDateTime(h.kickOff);
    const displayDate = formatDayMonthYear(date);
    return {
      id: `${h.matchId}-${h.role}`,
      match: `${h.homeTeam?.name ?? "—"} vs ${h.awayTeam?.name ?? "—"}`,
      date: displayDate || "—",
      role: h.role,
      score: h.homeScore === null || h.homeScore === undefined ? "—" : `${h.homeScore} - ${h.awayScore ?? 0}`,
      status: h.status,
    };
  });
  const s = summary.data;

  return (
    <>
      <DashboardTopbar title={t("dash.titles.referee")} subtitle={user?.org} />

      {!linkedId && <LinkRefereeCard onLink={link} />}

      <DashSection id="overview" title={t("sections.overview")} icon="bar-chart-3">
        <DashStats items={real ? [
          { value: historyRows.length, label: t("sections.appointments") },
          { value: s?.evaluationsCount ?? 0, label: "Evaluations", variant: "gold" },
          { value: fmt1(s?.avgOverall), label: "Avg. rating", variant: "white" },
          { value: real.isActive ? "Active" : "Inactive", label: "Status", variant: real.isActive ? "green" : "white" },
        ] : [
          { value: mine.length, label: t("sections.appointments") },
          { value: "118", label: "Yellow cards", variant: "gold" },
          { value: "6", label: "Red cards", variant: "red" },
          { value: "8.6", label: "Rating", variant: "white" },
        ]} />
      </DashSection>

      <DashSection id="profile" title={t("sections.profile")} icon="user"
        actions={<DashAction permission="profile:edit">{t("actions.editProfile")}</DashAction>}>
        <Card><CardBody>
          <div style={{ fontFamily: "var(--head)", fontSize: 24, fontWeight: 900 }}>{real ? fullName(real) : user?.name}</div>
          <div style={{ marginTop: 8, display: "flex", gap: 6 }}>
            {real ? (
              <>
                <Badge variant="gold">{real.isFifaBadge ? "FIFA" : real.badgeType || "—"}</Badge>
                <Badge variant={real.isActive ? "green" : "dim"}>{real.isActive ? "Active" : "Inactive"}</Badge>
              </>
            ) : (
              <><Badge variant="gold">FIFA Elite</Badge><Badge variant="green">Active</Badge></>
            )}
          </div>
          {real && (
            <div style={{ marginTop: 16 }}>
              <DashInfoRow label="Badge">{real.badgeType || "—"}</DashInfoRow>
              <DashInfoRow label="Division">{real.refereeDivision ?? "—"}</DashInfoRow>
              <DashInfoRow label="Nationality">{real.nationality || "—"}</DashInfoRow>
              <DashInfoRow label="City">{real.city || "—"}</DashInfoRow>
              {!serverLinked && (
                <DashInfoRow label={t("dash.referee.realProfile", "Real profile")}>
                  <button type="button" className="dash-btn dash-btn-o" onClick={unlink}>{t("dash.player.change", "Change")}</button>
                </DashInfoRow>
              )}
            </div>
          )}
        </CardBody></Card>
      </DashSection>

      <DashSection id="availability" title={t("sections.availability")} icon="calendar-days"
        actions={<DashAction permission="availability:manage">{t("actions.setAvailability")}</DashAction>}>
        <Card><CardBody>
          <DashInfoRow label="This week"><Badge variant="green">Available</Badge></DashInfoRow>
          <DashInfoRow label="Travel radius">National</DashInfoRow>
        </CardBody></Card>
      </DashSection>

      <DashSection id="matches" title={t("sections.appointments")} icon="calendar">
        {real ? (
          <Card style={{ overflowX: "auto" }}>
            <EntityTable
              rows={historyRows}
              empty="No appointments yet — they appear here once the federation assigns you to a match."
              columns={[
                { key: "match", label: "Match" },
                { key: "date", label: "Date", align: "center" },
                { key: "role", label: "Role", align: "center", render: (r) => <Badge variant="gold">{r.role}</Badge> },
                { key: "score", label: "Score", align: "center" },
                { key: "status", label: "Status", align: "center" },
              ]}
            />
          </Card>
        ) : (
          <>
            <Card><CardBody>
              <EntityForm
                submitLabel={t("actions.addAppointment")}
                onSubmit={(v) => dispatch(addAppointment({ ...v, refereeEmail: user.email }))}
                fields={[
                  { name: "match", label: "Match", required: true, placeholder: "Home vs Away" },
                  { name: "date", label: "Date", placeholder: "2026-06-20" },
                  { name: "role", label: "Role", type: "select", options: [
                    { value: "Center", label: "Center" }, { value: "AR1", label: "Assistant 1" },
                    { value: "AR2", label: "Assistant 2" }, { value: "VAR", label: "VAR" }, { value: "4th", label: "4th official" },
                  ] },
                ]}
              />
            </CardBody></Card>
            <Card style={{ overflowX: "auto" }}>
              <EntityTable
                rows={mine}
                onDelete={(r) => dispatch(removeAppointment(r.id))}
                deletePermission="availability:manage"
                empty="No appointments yet — add one above."
                columns={[
                  { key: "match", label: "Match" },
                  { key: "date", label: "Date", align: "center" },
                  { key: "role", label: "Role", align: "center", render: (r) => <Badge variant="gold">{r.role}</Badge> },
                ]}
              />
            </Card>
          </>
        )}
      </DashSection>

      {real && (
        <DashSection id="evaluations" title={t("sections.evaluations")} icon="star">
          <Card><CardBody>
            <DashInfoRow label="Game control">{fmt1(s?.avgGameControl)}</DashInfoRow>
            <DashInfoRow label="Rule application">{fmt1(s?.avgRuleApplication)}</DashInfoRow>
            <DashInfoRow label="Positioning">{fmt1(s?.avgPositioning)}</DashInfoRow>
            <DashInfoRow label="Communication">{fmt1(s?.avgCommunication)}</DashInfoRow>
          </CardBody></Card>
          <Card style={{ overflowX: "auto" }}>
            <EntityTable
              rows={evaluations.data ?? []}
              empty="No evaluations yet."
              columns={[
                { key: "createdAt", label: "Date", render: (r) => String(r.createdAt).slice(0, 10) },
                { key: "overallScore", label: "Overall", align: "center", render: (r) => fmt1(r.overallScore) },
                { key: "conflictedDecisions", label: "Conflicted", align: "center" },
                { key: "reportNotes", label: "Notes", render: (r) => r.reportNotes || "—" },
              ]}
            />
          </Card>
        </DashSection>
      )}

      <DashSection id="documents" title={t("sections.certifications")} icon="medal"
        actions={<DashAction permission="documents:manage" variant="o">{t("actions.uploadCertificate")}</DashAction>}>
        <Card><CardBody>
          <DashInfoRow label="FIFA badge 2025"><Badge variant="green">Verified</Badge></DashInfoRow>
          <DashInfoRow label="Fitness test"><Badge variant="green">Passed</Badge></DashInfoRow>
        </CardBody></Card>
      </DashSection>

      <DashSection id="billing" title={t("sections.billing")} icon="credit-card"
        actions={<DashAction permission="billing:manage" variant="o">{t("actions.managePlan")}</DashAction>}>
        <Card><CardBody>
          <DashInfoRow label="Plan">Referee · €15/yr</DashInfoRow>
          <DashInfoRow label="Status"><Badge variant="green">Active</Badge></DashInfoRow>
        </CardBody></Card>
      </DashSection>
    </>
  );
};

export default RefereeDashboard;
