import { useSelector } from "react-redux";
import { Link } from "react-router-dom";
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
import { usePlayer, useMyPlayer } from "../../players/hooks/usePlayers";
import { useTeams } from "../../teams/hooks/useTeams";
import { useFederations } from "../../governance/hooks/useGovernance";
import { useCurrentSeason, usePlayerSeasonStats } from "../../stats/hooks/useStats";
import { getLinkedPlayerId } from "../../../lib/myPlayerLink";
import { getIdToken } from "../../../lib/authToken";
import { fullName, ageFromDob } from "../../../lib/entityFormat";

/**
 * Player self-service panel.
 *
 * Con sesión de la API, la ficha es la que el admin vinculó a la cuenta
 * (myPlayer). Si no hay ninguna, se usa la que la cuenta eligió en el cliente
 * ("Use as my profile" en /player/:id — ver myPlayerLink.js). Con cualquiera de
 * las dos, el panel muestra TODOS los campos reales de ese jugador (API GraphQL). Si no ha elegido ninguno, cae al viejo mock por
 * email (dataSlice) y muestra un aviso para ir a elegir su perfil real.
 * Las estadísticas del perfil real son los totales de la temporada actual
 * (playerSeasonStats). Match log/media/documents/billing siguen mock: el
 * backend no expone esas entidades por jugador.
 */
const PlayerDashboard = () => {
  const { t } = useTranslation();
  const { user } = useAuth();

  const mine = useMyPlayer({ enabled: Boolean(getIdToken()) });
  const linkedId = getLinkedPlayerId(user?.email);
  const apiPlayer = usePlayer(mine.data ? null : linkedId);
  const apiTeams = useTeams({ page: 1, limit: 300 });
  const apiFederations = useFederations({ page: 1, limit: 300 });
  const real = mine.data ?? apiPlayer.data;
  const { season } = useCurrentSeason();
  const seasonStats = usePlayerSeasonStats(season?.id, real?.id).data;
  const realTeam = real ? apiTeams.data?.items?.find((tm) => tm.id === real.teamId) : null;
  const realFederation = realTeam ? apiFederations.data?.items?.find((f) => f.id === realTeam.federationId) : null;

  const players = useSelector(selectPlayers);
  const clubs = useSelector(selectClubs);
  const leagues = useSelector(selectLeagues);
  const countries = useSelector(selectCountries);

  const record = !real ? players.find((p) => p.accountEmail === user?.email) || null : null;
  const club = record ? clubs.find((c) => c.id === record.clubId) : null;
  const league = club ? leagues.find((l) => l.id === club.leagueId) : null;
  const country = league ? countries.find((c) => c.id === league.countryId) : null;

  return (
    <>
      <DashboardTopbar title={t("dash.titles.player")} subtitle={user?.org} />

      {!real && !linkedId && (
        <div className="wrap" style={{ paddingBottom: 0 }}>
          <div className="dash-empty" style={{ border: "1px solid var(--gold-border)", background: "var(--gold-dim)" }}>
            {t("dash.player.claimPrompt", "You haven't linked your real player profile yet.")}{" "}
            <Link to="/player" style={{ color: "var(--gold)" }}>{t("dash.player.claimCta", "Find yourself in the Players directory")}</Link>
          </div>
        </div>
      )}

      <DashSection id="overview" title={t("sections.overview")} icon="bar-chart-3">
        <DashStats items={real ? [
          { value: real.shirtNumber ?? "—", label: t("sections.profile") },
          { value: real.position || "—", label: "Position", variant: "gold" },
          { value: realTeam?.name ?? "—", label: t("sections.career"), variant: "blue" },
          { value: real.isActive ? "Active" : "Inactive", label: "Status", variant: real.isActive ? "green" : "white" },
        ] : [
          { value: record?.number ?? "—", label: t("sections.profile") },
          { value: record?.position ?? "—", label: "Position", variant: "gold" },
          { value: club?.name ?? "—", label: t("sections.career"), variant: "blue" },
          { value: "7.8", label: "Rating", variant: "white" },
        ]} />
      </DashSection>

      <DashSection id="profile" title={t("sections.profile")} icon="user"
        actions={<DashAction permission="profile:edit">{t("actions.editProfile")}</DashAction>}>
        <Card><CardBody>
          <div style={{ display: "flex", gap: 20, alignItems: "center" }}>
            <DashAvatar size={80}>{user?.avatar}</DashAvatar>
            <div>
              <div style={{ fontFamily: "var(--head)", fontSize: 26, fontWeight: 900 }}>{real ? fullName(real) : (record?.name || user?.name)}</div>
              <div style={{ marginTop: 6, display: "flex", gap: 6 }}>
                <Badge variant="green">{(real ? real.position : record?.position) || "Forward"}</Badge>
                {real ? (
                  <Badge variant={real.isActive ? "gold" : "dim"}>{real.isActive ? "Active" : "Inactive"}</Badge>
                ) : (
                  <Badge variant="gold">Verified</Badge>
                )}
              </div>
            </div>
          </div>
          {real && (
            <div style={{ marginTop: 16 }}>
              <DashInfoRow label={t("pages.player.kNationality")}>{real.nationality || "—"}</DashInfoRow>
              <DashInfoRow label={t("pages.player.kDob")}>
                {real.dateOfBirth ? `${String(real.dateOfBirth).slice(0, 10)}${ageFromDob(real.dateOfBirth) != null ? ` (Age ${ageFromDob(real.dateOfBirth)})` : ""}` : "—"}
              </DashInfoRow>
              <DashInfoRow label={t("pages.player.kHeight")}>{real.heightCm ? `${real.heightCm} cm` : "—"}</DashInfoRow>
              <DashInfoRow label={t("pages.player.kWeight")}>{real.weightKg ? `${real.weightKg} kg` : "—"}</DashInfoRow>
              <DashInfoRow label={t("pages.player.kFoot")}>{real.preferredFoot || "—"}</DashInfoRow>
              <DashInfoRow label={t("pages.player.kEmail", "Email")}>{real.email || "—"}</DashInfoRow>
              <DashInfoRow label={t("pages.player.kPhone", "Phone")}>{real.phone || "—"}</DashInfoRow>
              <DashInfoRow label={t("pages.player.kDataTier", "Data Tier")}>{real.dataTier || "—"}</DashInfoRow>
              <DashInfoRow label={t("pages.player.kMemberSince", "Registered")}>{real.createdAt ? String(real.createdAt).slice(0, 10) : "—"}</DashInfoRow>
              {!mine.data && (
                <DashInfoRow label={t("dash.player.changeProfile", "Real profile")}>
                  <Link to="/player" style={{ color: "var(--blue)" }}>{t("dash.player.change", "Change")}</Link>
                </DashInfoRow>
              )}
            </div>
          )}
        </CardBody></Card>
      </DashSection>

      <DashSection id="career" title={t("sections.career")} icon="building-2">
        <Card><CardBody>
          {real ? (
            realTeam ? (
              <>
                <div style={{ fontFamily: "var(--head)", fontSize: 22, fontWeight: 900 }}>{realTeam.name}</div>
                <DashInfoRow label={t("sections.leagues")}>{realFederation?.name || "—"}</DashInfoRow>
                <DashInfoRow label="National team">{realTeam.isNationalTeam ? "Yes" : "No"}</DashInfoRow>
                <DashInfoRow label="Category">{realTeam.teamGender || "—"}</DashInfoRow>
                <DashInfoRow label="Position">{real.position || "—"}</DashInfoRow>
                <DashInfoRow label="#">{real.shirtNumber ?? "—"}</DashInfoRow>
              </>
            ) : (
              <div className="dash-empty">{t("dash.player.freeAgent", "Free agent — not currently registered with a team.")}</div>
            )
          ) : club ? (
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

      <DashSection id="stats" title={t("sections.statistics")} icon="trending-up"
        actions={<DashAction permission="stats:edit">{t("actions.updateStats")}</DashAction>}>
        <Card><CardBody>
          {real ? (
            <>
              <DashInfoRow label="Season">{season?.name ?? "—"}</DashInfoRow>
              <DashInfoRow label="Appearances">{seasonStats?.appearances ?? 0}</DashInfoRow>
              <DashInfoRow label="Minutes played">{(seasonStats?.totalMinutes ?? 0).toLocaleString("en-US")}</DashInfoRow>
              <DashInfoRow label="Goals · Assists">{seasonStats?.totalGoals ?? 0} · {seasonStats?.totalAssists ?? 0}</DashInfoRow>
              <DashInfoRow label="Shots on target">{seasonStats?.totalShotsOnTarget ?? 0}</DashInfoRow>
              <DashInfoRow label="Cards">🟨 {seasonStats?.totalYellowCards ?? 0} · 🟥 {seasonStats?.totalRedCards ?? 0}</DashInfoRow>
            </>
          ) : (
            <>
              <DashInfoRow label="Minutes played">2,140</DashInfoRow>
              <DashInfoRow label="Shots on target">38</DashInfoRow>
              <DashInfoRow label="Pass accuracy">81%</DashInfoRow>
            </>
          )}
        </CardBody></Card>
      </DashSection>

      <DashSection id="matches" title={t("sections.matchLog")} icon="calendar">
        <Card><CardBody>
          <DashInfoRow label="vs Morocco · 14 Jun"><span className="green">⚽ 2 · ⭐ 8.4</span></DashInfoRow>
          <DashInfoRow label="vs Egypt · 09 Jun">⚽ 0 · ⭐ 6.9</DashInfoRow>
        </CardBody></Card>
      </DashSection>

      <DashSection id="media" title={t("sections.media")} icon="clapperboard"
        actions={<DashAction permission="media:manage">{t("actions.uploadMedia")}</DashAction>}>
        <Card><CardBody style={{ color: "var(--text2)", fontSize: 12 }}>3 highlight reels · 12 photos uploaded.</CardBody></Card>
      </DashSection>

      <DashSection id="documents" title={t("sections.documents")} icon="file-text"
        actions={<DashAction permission="documents:manage" variant="o">{t("actions.uploadDocument")}</DashAction>}>
        <Card><CardBody>
          <DashInfoRow label="Passport / ID"><Badge variant="green">Verified</Badge></DashInfoRow>
          <DashInfoRow label="Contract"><Badge variant="gold">Pending</Badge></DashInfoRow>
        </CardBody></Card>
      </DashSection>

      <DashSection id="billing" title={t("sections.billing")} icon="credit-card"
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
