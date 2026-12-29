import { Link, useNavigate, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Card, CardHead, CardBody } from "../../../components/atoms/Card";
import Badge from "../../../components/atoms/Badge";
import Icon from "../../../components/atoms/Icon";
import StatBox from "../../../components/atoms/StatBox";
import InfoList from "../../../components/molecules/InfoList";
import { usePlayer } from "../../players/hooks/usePlayers";
import { useTeams } from "../../teams/hooks/useTeams";
import { usePlayerMatchLog } from "../../matches/hooks/useMatches";
import { useCurrentSeason, usePlayerSeasonStats } from "../../stats/hooks/useStats";
import { useAuth } from "../../auth/hooks/useAuth";
import { ROLES } from "../../auth/config/roles";
import { fullName, ageFromDob, formatValue } from "../../../lib/entityFormat";
import { formatDayMonthYear, splitDateTime } from "../../../lib/dateTime";
import { setLinkedPlayerId } from "../../../lib/myPlayerLink";
import MediaGallery from "../../media/components/MediaGallery";
import RelatedNews from "../../news/components/RelatedNews";
import FavoriteStar from "../../favorites/components/FavoriteStar";

/** Quita duplicados según una clave (la API devuelve a veces filas repetidas). */
const uniqueBy = (items, key) => {
  const seen = new Set();
  return (items ?? []).filter((x) => {
    const k = key(x);
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
};

const initials = (p) => `${p.firstName?.[0] ?? ""}${p.lastName?.[0] ?? ""}`.toUpperCase();
const teamPath = (team) => (team.isNationalTeam ? `/national-squad/${team.id}` : `/club?team=${team.id}`);

/**
 * Ficha pública de un jugador (`/player/:id`), toda desde la API: perfil,
 * club, capitanía y valor de mercado (`player`), totales de la temporada actual
 * (`playerSeasonStats`), títulos (`achievements`), partidos internacionales
 * (`internationalCaps`), atributos (`attributeScores`) e historial de partidos
 * (`playerMatchStatistics` de los últimos partidos de su equipo).
 */
const PlayerPage = () => {
  const { t } = useTranslation();
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, role, isAuthenticated } = useAuth();
  const canClaim = isAuthenticated && role === ROLES.PLAYER;

  const apiPlayer = usePlayer(id);
  const apiTeams = useTeams({ page: 1, limit: 500 });
  const player = apiPlayer.data;
  const teams = apiTeams.data?.items ?? [];
  const teamOf = (teamId) => teams.find((tm) => tm.id === teamId);
  const team = player ? teamOf(player.teamId) : null;
  const { season } = useCurrentSeason();
  const stats = usePlayerSeasonStats(season?.id, player?.id).data;
  const log = usePlayerMatchLog(player?.id, player?.teamId);

  if (apiPlayer.isLoading) {
    return <div className="wrap"><div className="dash-empty">{t("pages.player.loading", "Loading…")}</div></div>;
  }

  if (apiPlayer.isError || !player) {
    return (
      <div className="wrap">
        <div className="dash-empty">
          {t("pages.player.notFound", "Player not found.")}{" "}
          <Link to="/player" style={{ color: "var(--green)" }}>{t("pages.player.backToList", "Back to players")}</Link>
        </div>
      </div>
    );
  }

  const age = ageFromDob(player.dateOfBirth);
  const achievements = uniqueBy(player.achievements, (a) => `${a.title}|${a.year}`)
    .sort((a, b) => (b.year ?? 0) - (a.year ?? 0));
  const caps = uniqueBy(player.internationalCaps, (c) => `${c.date}|${c.opponentTeamId}|${c.competition}`)
    .sort((a, b) => String(b.date ?? "").localeCompare(String(a.date ?? "")));
  const nationalTeam = caps.length ? teamOf(caps[0].teamId) : null;
  const attributes = player.attributeScores ?? [];

  const profileRows = [
    { k: t("pages.player.kFullName"), v: fullName(player) },
    { k: t("pages.player.kDob"), v: player.dateOfBirth ? `${String(player.dateOfBirth).slice(0, 10)}${age != null ? ` (Age ${age})` : ""}` : "—" },
    { k: t("pages.player.kNationality"), v: player.nationality || "—" },
    { k: t("pages.player.kPosition"), v: player.position || "—" },
    { k: t("pages.player.kHeight"), v: player.heightCm ? `${player.heightCm} cm` : "—" },
    { k: t("pages.player.kWeight"), v: player.weightKg ? `${player.weightKg} kg` : "—" },
    { k: t("pages.player.kFoot"), v: player.preferredFoot || "—" },
    { k: t("pages.player.kEmail", "Email"), v: player.email || "—" },
    { k: t("pages.player.kPhone", "Phone"), v: player.phone || "—" },
    {
      k: t("pages.player.kContract"),
      v: team?.name || t("pages.playersList.freeAgent", "Free agent"),
      vClassName: team ? "green" : undefined,
      vStyle: team ? { cursor: "pointer" } : undefined,
      onClick: team ? () => navigate(teamPath(team)) : undefined,
    },
    { k: t("pages.player.kMarketValue", "Market value"), v: formatValue(player.marketValue), vClassName: player.marketValue ? "gold" : undefined },
    { k: t("pages.player.kStatus", "Status"), v: player.isActive ? t("pages.playersList.active", "Active") : t("pages.playersList.inactive", "Inactive"), vClassName: player.isActive ? "green" : undefined },
  ];

  const handleClaim = () => {
    setLinkedPlayerId(user.email, id);
    navigate("/dashboard/player");
  };

  const statValue = (v) => (stats ? (v ?? 0).toLocaleString("en-US") : "—");

  return (
  <div>
    <div className="player-hero">
      <div className="pl-inner">
        <div style={{ display: "flex", alignItems: "flex-start", gap: 22, position: "relative" }}>
          <div className="pl-avatar" style={{ fontSize: 34, fontWeight: 900, overflow: "hidden" }}>
            {player.imageUrl
              ? <img src={player.imageUrl} alt={fullName(player)} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
              : initials(player)}
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: "var(--fs-xs)", color: "var(--text3)", letterSpacing: ".8px", textTransform: "uppercase", marginBottom: 6 }}>
              {[player.position, player.shirtNumber != null ? `#${player.shirtNumber}` : null, age != null ? `${age}` : null].filter(Boolean).join(" · ")}
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <div className="pl-name">{fullName(player)}</div>
              <FavoriteStar
                kind="player"
                refId={`/player/${player.id}`}
                to={`/player/${player.id}`}
                label={fullName(player)}
                sub={team?.name}
                playerId={player.id}
                teamId={team?.id}
              />
            </div>
            <div className="pl-pos-badge">{player.position || "—"}</div>
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 8, flexWrap: "wrap" }}>
              {team ? (
                <Link to={teamPath(team)} style={{ fontSize: 13, fontWeight: 600, color: "var(--text2)", textDecoration: "none" }}>{team.name}</Link>
              ) : (
                <span style={{ fontSize: 13, fontWeight: 600, color: "var(--text3)" }}>{t("pages.playersList.freeAgent", "Free agent")}</span>
              )}
              {(nationalTeam || player.nationality) && (
                <>
                  <span style={{ color: "var(--text3)" }}>|</span>
                  {nationalTeam ? (
                    <Link to={teamPath(nationalTeam)} style={{ fontSize: 13, fontWeight: 600, color: "var(--text2)", textDecoration: "none" }}>{nationalTeam.name}</Link>
                  ) : (
                    <span style={{ fontSize: 13, fontWeight: 600, color: "var(--text2)" }}>{player.nationality}</span>
                  )}
                </>
              )}
              {player.isCaptain && <Badge variant="gold">{t("pages.player.captain", "Captain")} <Icon name="🎖" size={13} /></Badge>}
              {player.marketValue ? <Badge variant="green">{formatValue(player.marketValue)}</Badge> : null}
            </div>
          </div>
          <div className="pl-number">{player.shirtNumber ?? "—"}</div>
        </div>
        <div className="stat-grid sg6" style={{ marginTop: 18 }}>
          <StatBox value={statValue(stats?.appearances)} label={t("pages.player.sApps")} variant="green" />
          <StatBox value={statValue(stats?.totalGoals)} label={t("pages.player.sGoals")} variant="gold" />
          <StatBox value={statValue(stats?.totalAssists)} label={t("pages.player.sAssists")} variant="blue" />
          <StatBox value={statValue(stats?.totalMinutes)} label={t("pages.player.sMinutes")} variant="white" />
          <StatBox value={statValue(stats?.totalYellowCards)} label={t("pages.player.sYellow")} variant="gold" />
          <StatBox value={statValue(stats?.totalRedCards)} label={t("pages.player.sRed")} variant="red" />
        </div>
        {season && <div style={{ fontSize: "var(--fs-xs)", color: "var(--text3)", marginTop: 6 }}>{season.name}</div>}
      </div>
    </div>

    <div className="wrap">
      <div className="grid-2">
        <div>
          <Card style={{ marginBottom: 14 }}>
            <CardHead
              title={t("pages.player.profile")}
              right={canClaim && (
                <button type="button" className="btn-explore" style={{ width: "auto", padding: "6px 14px", fontSize: "var(--fs-sm)" }} onClick={handleClaim}>
                  {t("pages.player.claimAsMe", "Use as my profile")}
                </button>
              )}
            />
            <CardBody>
              <InfoList rows={profileRows} />
            </CardBody>
          </Card>

          <Card style={{ marginBottom: 14 }}>
            <CardHead title={t("pages.player.honours")} right={achievements.length ? <Badge variant="gold">{achievements.length}</Badge> : null} />
            <CardBody>
              {achievements.length ? (
                <InfoList rows={achievements.map((a) => ({
                  k: a.year ?? "—",
                  v: <><Icon name="🏆" size={13} /> {a.title}{a.teamId && teamOf(a.teamId) ? ` (${teamOf(a.teamId).name})` : ""}</>,
                }))} />
              ) : (
                <div className="dash-empty">{t("pages.player.noHonours", "No honours recorded yet.")}</div>
              )}
            </CardBody>
          </Card>

          <Card style={{ marginBottom: 14 }}>
            <CardHead title={t("pages.player.internationalCaps", "International caps")} right={<Badge variant="blue">{caps.length}</Badge>} />
            <CardBody>
              {caps.length ? (
                <InfoList rows={caps.map((c) => ({
                  k: c.date ? String(c.date).slice(0, 10) : "—",
                  v: `${teamOf(c.teamId)?.name ?? "—"} vs ${teamOf(c.opponentTeamId)?.name ?? "—"}${c.competition ? ` · ${c.competition}` : ""}`,
                }))} />
              ) : (
                <div className="dash-empty">{t("pages.player.noCaps", "No international caps recorded.")}</div>
              )}
            </CardBody>
          </Card>

          {attributes.length > 0 && (
            <Card>
              <CardHead title={t("pages.player.attributes", "Attributes")} />
              <CardBody>
                {attributes.map((a) => (
                  <div key={a.id} style={{ marginBottom: 9 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 3 }}>
                      <span style={{ fontSize: "var(--fs-sm)", color: "var(--text2)" }}>{a.displayName || a.code}{a.category ? ` · ${a.category}` : ""}</span>
                      <span style={{ fontFamily: "var(--mono)", fontSize: "var(--fs-sm)", color: "var(--green)" }}>{a.scoreValue ?? "—"}</span>
                    </div>
                    <div className="prog-bar"><div className="prog-fill" style={{ width: `${Math.min(100, a.scoreValue ?? 0)}%` }} /></div>
                  </div>
                ))}
              </CardBody>
            </Card>
          )}
        </div>

        <Card>
          <CardHead title={t("pages.player.matchLog")} right={team ? <Badge variant="gold">{team.name}</Badge> : null} />
          <div className="match-grid hd">
            <div>#</div><div>{t("pages.player.thDate")}</div><div>{t("pages.player.thOpponent", "Opponent")}</div><div className="r">{t("pages.player.thMin")}</div>
            <div className="c">G</div><div className="c">A</div><div className="c">YC</div><div className="c">RC</div><div className="c">{t("pages.player.thResult", "Res.")}</div>
          </div>
          {log.isLoading && <div className="dash-empty">{t("pages.player.loading", "Loading…")}</div>}
          {!log.isLoading && log.rows.length === 0 && (
            <div className="dash-empty">{t("pages.player.noMatches", "No match statistics recorded yet.")}</div>
          )}
          {log.rows.map(({ match: m, stat: s }, i) => {
            const home = m.homeTeamId === player.teamId;
            const own = home ? m.homeScore : m.awayScore;
            const other = home ? m.awayScore : m.homeScore;
            const res = own > other ? "W" : own === other ? "D" : "L";
            return (
              <div className="match-grid" key={m.id} style={{ cursor: "pointer" }} onClick={() => navigate(`/match/${m.id}`)}>
                <div style={{ fontFamily: "var(--mono)", color: "var(--text3)" }}>{i + 1}</div>
                <div style={{ color: "var(--text3)" }}>{formatDayMonthYear(splitDateTime(m.kickOff).date) || "—"}</div>
                <div>{home ? "vs" : "@"} {teamOf(home ? m.awayTeamId : m.homeTeamId)?.name ?? "—"}</div>
                <div className="r mn">{s.minutesPlayed ?? 0}&apos;</div>
                <div className={`c mn ${s.goals ? "g" : ""}`}>{s.goals ?? 0}</div>
                <div className="c mn" style={s.assists ? { color: "var(--blue)" } : undefined}>{s.assists ?? 0}</div>
                <div className={`c mn ${s.yellowCards ? "gold" : ""}`}>{s.yellowCards || "—"}</div>
                <div className={`c mn ${s.redCards ? "r" : ""}`}>{s.redCards || "—"}</div>
                <div className="c"><span className={`fp ${res === "W" ? "fw" : res === "D" ? "fd" : "fl"}`}>{res}</span> <span className="mn" style={{ fontSize: "var(--fs-xs)" }}>{own}–{other}</span></div>
              </div>
            );
          })}
        </Card>

        <div style={{ marginTop: 14 }}>
          <MediaGallery ownerType="PLAYER" ownerId={player.id} />
        </div>
        <div style={{ marginTop: 14 }}>
          <RelatedNews entityType="PLAYER" entityId={player.id} />
        </div>
      </div>
    </div>
  </div>
  );
};

export default PlayerPage;
