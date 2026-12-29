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
import { usePlayer, useMyPlayer } from "../../players/hooks/usePlayers";
import { useTeams } from "../../teams/hooks/useTeams";
import { useFederations } from "../../governance/hooks/useGovernance";
import { useCurrentSeason, usePlayerSeasonStats } from "../../stats/hooks/useStats";
import { getLinkedPlayerId } from "../../../lib/myPlayerLink";
import { getIdToken } from "../../../lib/authToken";
import { fullName, ageFromDob } from "../../../lib/entityFormat";
import { IconText } from "../../../components/atoms/Icon";

/**
 * Player self-service panel. Linked profile comes from the API (myPlayer) or
 * the profile chosen on this device (myPlayerLink) and reads real fields and
 * current-season stats. No mock fallback: without a linked player it shows an
 * empty state with a link to the directory.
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
          { value: "—", label: t("sections.profile") },
          { value: "—", label: "Position", variant: "gold" },
          { value: "—", label: t("sections.career"), variant: "blue" },
          { value: "—", label: "Rating", variant: "white" },
        ]} />
      </DashSection>

      <DashSection id="profile" title={t("sections.profile")} icon="user"
        actions={<DashAction permission="profile:edit">{t("actions.editProfile")}</DashAction>}>
        <Card><CardBody>
          {real ? (
            <>
              <div style={{ display: "flex", gap: 20, alignItems: "center" }}>
                <DashAvatar size={80}>{user?.avatar}</DashAvatar>
                <div>
                  <div style={{ fontFamily: "var(--head)", fontSize: 26, fontWeight: 900 }}>{fullName(real)}</div>
                  <div style={{ marginTop: 6, display: "flex", gap: 6 }}>
                    <Badge variant="green">{real.position || "—"}</Badge>
                    <Badge variant={real.isActive ? "gold" : "dim"}>{real.isActive ? "Active" : "Inactive"}</Badge>
                  </div>
                </div>
              </div>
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
            </>
          ) : (
            <div className="dash-empty">{t("dash.player.noProfile", "No player profile linked yet.")}</div>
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
          ) : (
            <div className="dash-empty">{t("dash.player.noCareer", "Link a player profile to see your club and career.")}</div>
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
              <DashInfoRow label="Cards"><IconText text={`🟨 ${seasonStats?.totalYellowCards ?? 0} · 🟥 ${seasonStats?.totalRedCards ?? 0}`} size={13} /></DashInfoRow>
            </>
          ) : (
            <div className="dash-empty">{t("dash.player.noStats", "No player profile linked yet.")}</div>
          )}
        </CardBody></Card>
      </DashSection>

      <DashSection id="billing" title={t("sections.billing")} icon="credit-card"
        actions={<DashAction permission="billing:manage" variant="o">{t("actions.managePlan")}</DashAction>}>
        <Card><CardBody>
          <div className="dash-empty">{t("dash.noBillingData", "No billing information available from the backend yet.")}</div>
        </CardBody></Card>
      </DashSection>
    </>
  );
};

export default PlayerDashboard;
