import { useSelector, useDispatch } from "react-redux";
import { useTranslation } from "react-i18next";
import DashboardTopbar from "../components/DashboardTopbar";
import DashSection from "../components/DashSection";
import DashStats from "../components/DashStats";
import DashAction from "../components/DashAction";
import DashInfoRow from "../components/DashInfoRow";
import EntityForm from "../components/EntityForm";
import EntityTable from "../components/EntityTable";
import { Card, CardBody } from "../../../components/atoms/Card";
import Badge from "../../../components/atoms/Badge";
import { useAuth } from "../../auth/hooks/useAuth";
import { selectPlayers, selectClubs, selectLeagues, selectCountries, addPlayer, removePlayer } from "../../../app/slices/dataSlice";

/** Club panel: its own club + roster (players it registers), transfers. */
const ClubDashboard = () => {
  const { t } = useTranslation();
  const { user } = useAuth();
  const dispatch = useDispatch();
  const allPlayers = useSelector(selectPlayers);
  const clubs = useSelector(selectClubs);
  const leagues = useSelector(selectLeagues);
  const countries = useSelector(selectCountries);

  const club = clubs.find((c) => c.ownerEmail === user?.email) || null;
  const league = club ? leagues.find((l) => l.id === club.leagueId) : null;
  const country = league ? countries.find((c) => c.id === league.countryId) : null;
  const players = club ? allPlayers.filter((p) => p.clubId === club.id) : [];

  return (
    <>
      <DashboardTopbar title={t("dash.titles.club")} subtitle={club ? club.name : user?.name} />

      <DashSection id="overview" title={t("sections.overview")} icon="📊">
        <DashStats items={[
          { value: players.length, label: t("sections.roster") },
          { value: league ? `Div ${league.division}` : "—", label: "Division", variant: "blue" },
          { value: country?.name || "—", label: t("sections.countries"), variant: "gold" },
          { value: "€48M", label: "Squad value", variant: "white" },
        ]} />
      </DashSection>

      <DashSection id="profile" title={t("sections.clubProfile")} icon="🏟"
        actions={<DashAction permission="profile:edit">{t("actions.editClub")}</DashAction>}>
        <Card><CardBody>
          {club ? (
            <>
              <div style={{ fontFamily: "var(--head)", fontSize: 24, fontWeight: 900 }}>{club.crest} {club.name}</div>
              <DashInfoRow label={t("sections.leagues")}>{league?.name || "—"}</DashInfoRow>
              <DashInfoRow label={t("sections.countries")}>{country?.name || "—"}</DashInfoRow>
            </>
          ) : (
            <div className="dash-empty">No club is linked to {user?.email}. Ask the platform admin to set this account as a club owner.</div>
          )}
        </CardBody></Card>
      </DashSection>

      <DashSection id="roster" title={t("sections.roster")} icon="👥">
        {club && (
          <Card><CardBody>
            <EntityForm
              submitLabel={t("actions.addPlayer")}
              onSubmit={(v) => dispatch(addPlayer({ ...v, clubId: club.id }))}
              fields={[
                { name: "name", label: "Player name", required: true },
                { name: "position", label: "Position", placeholder: "FW / MF / DF / GK" },
                { name: "number", label: "Shirt number", type: "number" },
                { name: "accountEmail", label: "Link to player account (email)", type: "email", placeholder: "optional — shows in their dashboard" },
              ]}
            />
          </CardBody></Card>
        )}
        <Card style={{ overflowX: "auto" }}>
          <EntityTable
            rows={players}
            onDelete={(r) => dispatch(removePlayer(r.id))}
            deletePermission="roster:manage"
            empty="No players registered yet — add one above."
            columns={[
              { key: "name", label: "Player" },
              { key: "position", label: "Pos", align: "center" },
              { key: "number", label: "#", align: "center" },
              { key: "accountEmail", label: "Account", render: (r) => <span className="mn">{r.accountEmail || "—"}</span> },
            ]}
          />
        </Card>
      </DashSection>

      <DashSection id="transfers" title={t("sections.transfers")} icon="🔁"
        actions={<DashAction permission="transfers:manage">{t("actions.newTransfer")}</DashAction>}>
        <Card><CardBody>
          <DashInfoRow label="Incoming · S. Diallo"><Badge variant="gold">Negotiating</Badge></DashInfoRow>
          <DashInfoRow label="Outgoing · M. Salah Jr"><Badge variant="green">Agreed</Badge></DashInfoRow>
        </CardBody></Card>
      </DashSection>

      <DashSection id="analytics" title={t("sections.analytics")} icon="📈"
        actions={<DashAction permission="analytics:view" variant="o">{t("actions.openReports")}</DashAction>}>
        <Card><CardBody style={{ color: "var(--text2)", fontSize: 12 }}>League position 1st · xG diff +14 · attendance 78%.</CardBody></Card>
      </DashSection>

      <DashSection id="billing" title={t("sections.billing")} icon="💳"
        actions={<DashAction permission="billing:manage" variant="o">{t("actions.managePlan")}</DashAction>}>
        <Card><CardBody>
          <DashInfoRow label="Plan">Clubs · €500/yr</DashInfoRow>
          <DashInfoRow label="Status"><Badge variant="green">Active</Badge></DashInfoRow>
        </CardBody></Card>
      </DashSection>
    </>
  );
};

export default ClubDashboard;
