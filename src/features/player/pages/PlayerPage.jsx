import { Link, useNavigate, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Card, CardHead, CardBody } from "../../../components/atoms/Card";
import Badge from "../../../components/atoms/Badge";
import StatBox from "../../../components/atoms/StatBox";
import InfoList from "../../../components/molecules/InfoList";
import { usePlayer } from "../../players/hooks/usePlayers";
import { useTeams } from "../../teams/hooks/useTeams";
import { useAuth } from "../../auth/hooks/useAuth";
import { ROLES } from "../../auth/config/roles";
import { fullName, ageFromDob } from "../../../lib/entityFormat";
import { setLinkedPlayerId } from "../../../lib/myPlayerLink";

const matches = [
  { n: 1, date: "Aug 19", comp: "Serie A · vs Hellas", min: "90'", g: "1", gV: "g", a: "0", yc: "—", rc: "—", rat: "9.1", ratV: "r-hi" },
  { n: 2, date: "Aug 26", comp: "Serie A · vs Parma", min: "90'", g: "0", a: "1", aV: "blue", yc: "1", ycV: "gold", rc: "—", rat: "7.4", ratV: "r-md" },
  { n: 3, date: "Sep 1", comp: "Serie A · vs Juventus", min: "72'", g: "0", a: "0", yc: "—", rc: "—", rat: "6.8", ratV: "r-md" },
  { n: 4, date: "Sep 18", comp: "UCL · vs PSG", min: "90'", g: "1", gV: "g", a: "1", aV: "blue", yc: "—", rc: "—", rat: "9.4", ratV: "r-hi" },
  { n: 5, date: "Sep 22", comp: "Serie A · vs AC Milan", min: "90'", g: "0", a: "2", aV: "blue", yc: "—", rc: "—", rat: "8.7", ratV: "r-hi" },
  { n: 6, date: "Oct 6", comp: "Serie A · vs Roma", min: "85'", g: "2", gV: "g", a: "0", yc: "1", ycV: "gold", rc: "—", rat: "9.6", ratV: "r-hi" },
  { n: 7, date: "Oct 19", comp: "UCL · vs Leipzig", min: "90'", g: "0", a: "1", aV: "blue", yc: "—", rc: "—", rat: "8.2", ratV: "r-hi" },
  { n: 8, date: "Oct 27", comp: "Serie A · vs Atalanta", min: "90'", g: "1", gV: "g", a: "0", yc: "—", rc: "1", rcV: "r", rat: "5.9", ratV: "r-lo" },
];

const PlayerPage = () => {
  const { t } = useTranslation();
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, role, isAuthenticated } = useAuth();
  const canClaim = isAuthenticated && role === ROLES.PLAYER;

  // El match log y honores siguen mock (el backend aún no expone estadísticas
  // de partidos); el resto del panel viene de la API real, por id.
  const apiPlayer = usePlayer(id);
  const apiTeams = useTeams({ page: 1, limit: 300 });
  const player = apiPlayer.data;
  const teamName = player
    ? (apiTeams.data?.items ?? []).find((tm) => tm.id === player.teamId)?.name
    : null;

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

  const heroName = fullName(player);
  const heroNumber = player.shirtNumber ?? "—";

  const profileRows = [
    { k: t("pages.player.kFullName"), v: fullName(player) },
    { k: t("pages.player.kDob"), v: player.dateOfBirth ? `${String(player.dateOfBirth).slice(0, 10)}${ageFromDob(player.dateOfBirth) != null ? ` (Age ${ageFromDob(player.dateOfBirth)})` : ""}` : "—" },
    { k: t("pages.player.kNationality"), v: player.nationality || "—" },
    { k: t("pages.player.kPosition"), v: player.position || "—" },
    { k: t("pages.player.kHeight"), v: player.heightCm ? `${player.heightCm} cm` : "—" },
    { k: t("pages.player.kWeight"), v: player.weightKg ? `${player.weightKg} kg` : "—" },
    { k: t("pages.player.kFoot"), v: player.preferredFoot || "—" },
    { k: t("pages.player.kContract"), v: teamName || "Free agent", vClassName: teamName ? "green" : undefined },
    { k: t("pages.player.kStatus", "Status"), v: player.isActive ? t("pages.playersList.active", "Active") : t("pages.playersList.inactive", "Inactive"), vClassName: player.isActive ? "green" : undefined },
    { k: t("pages.player.kDataTier", "Data Tier"), v: player.dataTier || "—" },
    { k: t("pages.player.kMemberSince", "Registered"), v: player.createdAt ? String(player.createdAt).slice(0, 10) : "—" },
  ];

  const handleClaim = () => {
    setLinkedPlayerId(user.email, id);
    navigate("/dashboard/player");
  };

  return (
  <div>
    <div className="player-hero">
      <div className="pl-inner">
        <div style={{ display: "flex", alignItems: "flex-start", gap: 22, position: "relative" }}>
          <div className="pl-avatar" style={{ fontSize: 52 }}>🇨🇲</div>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 10, color: "var(--text3)", letterSpacing: ".8px", textTransform: "uppercase", marginBottom: 6 }}>
              {t("pages.player.eyebrow")}
            </div>
            <div className="pl-name">{heroName}</div>
            <div className="pl-pos-badge">{player.position || t("pages.player.posBadge")}</div>
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 8 }}>
              <span style={{ fontSize: 18 }}>🇮🇹</span><span style={{ fontSize: 13, fontWeight: 600, color: "var(--text2)" }}>SSC Napoli</span>
              <span style={{ color: "var(--text3)" }}>|</span>
              <span style={{ fontSize: 18 }}>🇨🇲</span><span style={{ fontSize: 13, fontWeight: 600, color: "var(--text2)" }}>Cameroon · Captain 🎖</span>
            </div>
          </div>
          <div className="pl-number">{heroNumber}</div>
        </div>
        <div className="stat-grid sg6" style={{ marginTop: 18 }}>
          <StatBox value="38" label={t("pages.player.sApps")} variant="green" />
          <StatBox value="11" label={t("pages.player.sGoals")} variant="gold" />
          <StatBox value="9" label={t("pages.player.sAssists")} variant="blue" />
          <StatBox value="3,214" label={t("pages.player.sMinutes")} variant="white" />
          <StatBox value="5" label={t("pages.player.sYellow")} variant="gold" />
          <StatBox value="1" label={t("pages.player.sRed")} variant="red" />
        </div>
      </div>
    </div>

    <div className="wrap">
      <div className="grid-2">
        <div>
          <Card style={{ marginBottom: 14 }}>
            <CardHead
              title={t("pages.player.profile")}
              right={canClaim && (
                <button type="button" className="btn-explore" style={{ width: "auto", padding: "6px 14px", fontSize: 11 }} onClick={handleClaim}>
                  {t("pages.player.claimAsMe", "Use as my profile")}
                </button>
              )}
            />
            <CardBody>
              <InfoList rows={profileRows} />
            </CardBody>
          </Card>
          <Card>
            <CardHead title={t("pages.player.honours")} />
            <CardBody>
              <InfoList
                rows={[
                  { k: "AFCON", v: "🥇 Winner 2021 (Cameroon)" },
                  { k: "Serie A", v: "🥇 Champion 2022/23 (Napoli)" },
                  { k: "World Cup", v: "2022 Qatar — Group Stage" },
                ]}
              />
            </CardBody>
          </Card>
        </div>

        <Card>
          <CardHead title={t("pages.player.matchLog")} right={<Badge variant="gold">Serie A + UCL</Badge>} />
          <div className="match-grid hd">
            <div>#</div><div>{t("pages.player.thDate")}</div><div>{t("pages.player.thCompetition")}</div><div className="r">{t("pages.player.thMin")}</div>
            <div className="c">G</div><div className="c">A</div><div className="c">YC</div><div className="c">RC</div><div className="c">Rat.</div>
          </div>
          {matches.map((m) => (
            <div className="match-grid" key={m.n}>
              <div style={{ fontFamily: "var(--mono)", color: "var(--text3)" }}>{m.n}</div>
              <div style={{ color: "var(--text3)" }}>{m.date}</div>
              <div>{m.comp}</div>
              <div className="r mn">{m.min}</div>
              <div className={`c mn ${m.gV || ""}`}>{m.g}</div>
              <div className="c mn" style={m.aV ? { color: `var(--${m.aV})` } : undefined}>{m.a}</div>
              <div className={`c mn ${m.ycV || ""}`}>{m.yc}</div>
              <div className={`c mn ${m.rcV || ""}`}>{m.rc}</div>
              <div><span className={`mrating ${m.ratV}`}>{m.rat}</span></div>
            </div>
          ))}
          <div style={{ padding: "9px 14px", fontSize: 10, color: "var(--text3)", borderTop: "1px solid var(--border)" }}>
            {t("pages.player.footer")}<span style={{ color: "var(--blue)", cursor: "pointer" }}>{t("pages.player.viewSeason")}</span>
          </div>
        </Card>
      </div>
    </div>
  </div>
  );
};

export default PlayerPage;
