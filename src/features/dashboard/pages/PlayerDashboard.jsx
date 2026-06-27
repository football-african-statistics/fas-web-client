import { useSelector } from "react-redux";
import { useTranslation } from "react-i18next";
import DashboardTopbar from "../components/DashboardTopbar";
import DashSection from "../components/DashSection";
import DashStats from "../components/DashStats";
import DashAction from "../components/DashAction";
import DashInfoRow from "../components/DashInfoRow";
import DashAvatar from "../components/DashAvatar";
import { Card, CardBody } from "../../../components/atoms/Card";
import Badge from "../../../components/atoms/Badge";
import { useAuth } from "../../auth/hooks/useAuth";
import { selectPlayers, selectClubs, selectLeagues, selectCountries } from "../../../app/slices/dataSlice";

/** Player self-service panel. The "My Club" section reflects the record a club
 *  registered for this account — the end of the Admin→Club→Player data chain. */
const PlayerDashboard = () => {
  const { t } = useTranslation();
  const { user } = useAuth();
  const players = useSelector(selectPlayers);
  const clubs = useSelector(selectClubs);
  const leagues = useSelector(selectLeagues);
  const countries = useSelector(selectCountries);

  const record = players.find((p) => p.accountEmail === user?.email) || null;
  const club = record ? clubs.find((c) => c.id === record.clubId) : null;
  const league = club ? leagues.find((l) => l.id === club.leagueId) : null;
  const country = league ? countries.find((c) => c.id === league.countryId) : null;

  return (
    <>
      <DashboardTopbar title={t("dash.titles.player")} subtitle={user?.org} />

      <DashSection id="overview" title={t("sections.overview")} icon="📊">
        <DashStats items={[
          { value: record?.number ?? "—", label: t("sections.profile") },
          { value: record?.position ?? "—", label: "Position", variant: "gold" },
          { value: club?.name ?? "—", label: t("sections.career"), variant: "blue" },
          { value: "7.8", label: "Rating", variant: "white" },
        ]} />
      </DashSection>

      <DashSection id="profile" title={t("sections.profile")} icon="👤"
        actions={<DashAction permission="profile:edit">{t("actions.editProfile")}</DashAction>}>
        <Card><CardBody>
          <div style={{ display: "flex", gap: 20, alignItems: "center" }}>
            <DashAvatar size={80}>{user?.avatar}</DashAvatar>
            <div>
              <div style={{ fontFamily: "var(--head)", fontSize: 26, fontWeight: 900 }}>{record?.name || user?.name}</div>
              <div style={{ marginTop: 6, display: "flex", gap: 6 }}>
                <Badge variant="green">{record?.position || "Forward"}</Badge>
                <Badge variant="gold">Verified</Badge>
              </div>
            </div>
          </div>
        </CardBody></Card>
      </DashSection>

      <DashSection id="career" title={t("sections.career")} icon="🏟">
        <Card><CardBody>
          {club ? (
            <>
              <div style={{ fontFamily: "var(--head)", fontSize: 22, fontWeight: 900 }}>{club.crest} {club.name}</div>
              <DashInfoRow label={t("sections.leagues")}>{league?.name || "—"}</DashInfoRow>
              <DashInfoRow label={t("sections.countries")}>{country?.name || "—"}</DashInfoRow>
              <DashInfoRow label="Position">{record?.position || "—"}</DashInfoRow>
              <DashInfoRow label="#">{record?.number ?? "—"}</DashInfoRow>
            </>
          ) : (
            <div className="dash-empty">No club has registered you yet. Once a club adds you with your email ({user?.email}), your club, league and country will appear here.</div>
          )}
        </CardBody></Card>
      </DashSection>

      <DashSection id="stats" title={t("sections.statistics")} icon="📈"
        actions={<DashAction permission="stats:edit">{t("actions.updateStats")}</DashAction>}>
        <Card><CardBody>
          <DashInfoRow label="Minutes played">2,140</DashInfoRow>
          <DashInfoRow label="Shots on target">38</DashInfoRow>
          <DashInfoRow label="Pass accuracy">81%</DashInfoRow>
        </CardBody></Card>
      </DashSection>

      <DashSection id="matches" title={t("sections.matchLog")} icon="📅">
        <Card><CardBody>
          <DashInfoRow label="vs Morocco · 14 Jun"><span className="green">⚽ 2 · ⭐ 8.4</span></DashInfoRow>
          <DashInfoRow label="vs Egypt · 09 Jun">⚽ 0 · ⭐ 6.9</DashInfoRow>
        </CardBody></Card>
      </DashSection>

      <DashSection id="media" title={t("sections.media")} icon="🎬"
        actions={<DashAction permission="media:manage">{t("actions.uploadMedia")}</DashAction>}>
        <Card><CardBody style={{ color: "var(--text2)", fontSize: 12 }}>3 highlight reels · 12 photos uploaded.</CardBody></Card>
      </DashSection>

      <DashSection id="documents" title={t("sections.documents")} icon="📄"
        actions={<DashAction permission="documents:manage" variant="o">{t("actions.uploadDocument")}</DashAction>}>
        <Card><CardBody>
          <DashInfoRow label="Passport / ID"><Badge variant="green">Verified</Badge></DashInfoRow>
          <DashInfoRow label="Contract"><Badge variant="gold">Pending</Badge></DashInfoRow>
        </CardBody></Card>
      </DashSection>

      <DashSection id="billing" title={t("sections.billing")} icon="💳"
        actions={<DashAction permission="billing:manage" variant="o">{t("actions.managePlan")}</DashAction>}>
        <Card><CardBody>
          <DashInfoRow label="Plan">Player Package 1 · €25/yr</DashInfoRow>
          <DashInfoRow label="Status"><Badge variant="green">Active</Badge></DashInfoRow>
        </CardBody></Card>
      </DashSection>
    </>
  );
};

export default PlayerDashboard;
