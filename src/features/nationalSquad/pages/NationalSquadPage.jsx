import { useNavigate, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import PageHero from "../../../components/molecules/PageHero";
import Badge from "../../../components/atoms/Badge";
import StatBox from "../../../components/atoms/StatBox";
import { Card, CardHead } from "../../../components/atoms/Card";
import { useTeams, useNationalTeamSquad } from "../../teams/hooks/useTeams";
import { usePlayers } from "../../players/hooks/usePlayers";
import { useSquadCallUps } from "../../squads/hooks/useSquads";
import { toDateInput } from "../../../lib/dateTime";
import { fullName, positionGroup, formatValue } from "../../../lib/entityFormat";
import { IconText } from "../../../components/atoms/Icon";

const POS_ORDER = ["GK", "DEF", "MID", "FWD"];

/** Agrupa jugadores reales de un equipo nacional en GK/DEF/MID/FWD. */
const buildSquad = (players, team) =>
  POS_ORDER.map((pos) => ({
    pos,
    players: players
      .filter((p) => positionGroup(p.position) === pos)
      .map((p) => ({ id: p.id, num: p.shirtNumber ?? "—", name: fullName(p), club: team.name, caps: "—", val: "—" })),
  })).filter((g) => g.players.length > 0);

/** Read model `nationalTeamSquad` → grupos GK/DEF/MID/FWD de la página. */
const buildFromReadModel = (squad, clubName) => {
  const lines = { GK: squad.goalkeepers, DEF: squad.defenders, MID: squad.midfielders, FWD: squad.forwards };
  return POS_ORDER.map((pos) => ({
    pos,
    players: (lines[pos] ?? []).map((p) => ({
      id: p.playerId,
      num: p.shirtNumber ?? "—",
      name: p.isCaptain ? `${p.name} ★` : p.name,
      star: p.isCaptain,
      club: clubName(p.clubTeamId) ?? "—",
      caps: p.caps,
      val: formatValue(p.marketValue),
    })),
  })).filter((g) => g.players.length > 0);
};

const squad = [
  { pos: "GK", players: [
    { num: 16, name: "André Onana", club: "Man United 🏴", caps: 47, val: "€32M" },
    { num: 1, name: "Fabrice Ondoa", club: "Wuhan 🇨🇳", caps: 38, val: "€2M" },
  ] },
  { pos: "DEF", players: [
    { num: 3, name: "Nouhou Tolo", club: "Seattle 🇺🇸", caps: 41, val: "€5M" },
    { num: 2, name: "Collins Fai", club: "Al-Tai 🇸🇦", caps: 56, val: "€2M" },
    { num: 5, name: "Michael Ngadeu", club: "Saint-Étienne 🇫🇷", caps: 62, val: "€3M" },
  ] },
  { pos: "MID", players: [
    { num: 99, name: "Zambo Anguissa ★", club: "Napoli 🇮🇹", caps: 72, val: "€55M", star: true },
    { num: 8, name: "Martin Hongla", club: "Hellas Verona 🇮🇹", caps: 34, val: "€6M" },
    { num: 18, name: "Pierre Kunde", club: "Olympiacos 🇬🇷", caps: 29, val: "€7M" },
  ] },
  { pos: "FWD", players: [
    { num: 9, name: "Vincent Aboubakar", club: "Hannover 🇩🇪", caps: 97, val: "€4M" },
    { num: 10, name: "Karl Toko Ekambi", club: "Abha 🇸🇦", caps: 60, val: "€8M" },
    { num: 12, name: "Bryan Mbeumo", club: "Brentford 🏴", caps: 22, val: "€45M" },
  ] },
];

/**
 * Plantilla de una selección nacional (`/national-squad/:teamId`, o la primera
 * selección de la API en `/national-squad`).
 * API-first: read model `nationalTeamSquad` (caps, valor, capitán, ranking,
 * historial AFCON); si viene vacío, jugadores con `teamId` de la selección;
 * y, sin datos, la plantilla de demostración de Camerún. Debajo, la última
 * convocatoria publicada (squadCallUps con publishedOnly).
 */
const NationalSquadPage = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { teamId } = useParams();
  const groupLabel = (pos) =>
    pos === "GK" ? t("p5.sq.goalkeepers") : pos === "DEF" ? t("p5.sq.defenders") : pos === "MID" ? t("p5.sq.midfielders") : t("p5.sq.forwards");

  const apiTeams = useTeams({ page: 1, limit: 300 });
  const apiPlayers = usePlayers({ page: 1, limit: 500 });
  const teams = apiTeams.data?.items ?? [];
  const nationalTeams = teams.filter((tm) => tm.isNationalTeam).sort((a, b) => a.name.localeCompare(b.name));
  const nationalTeam = teamId ? teams.find((tm) => tm.id === teamId) : teams.find((tm) => tm.isNationalTeam);
  const readModel = useNationalTeamSquad(nationalTeam?.id).data;
  const clubName = (id) => teams.find((tm) => tm.id === id)?.name;
  const callUps = useSquadCallUps(nationalTeam?.id, { publishedOnly: true }).data ?? [];
  const latestCallUp = [...callUps].sort((a, b) => String(b.publishedAt).localeCompare(String(a.publishedAt)))[0];
  const playerName = (id) => fullName((apiPlayers.data?.items ?? []).find((p) => p.id === id)) || "—";

  const rmGroups = readModel ? buildFromReadModel(readModel, clubName) : [];
  const rmSize = rmGroups.reduce((n, g) => n + g.players.length, 0);
  const teamPlayers = nationalTeam ? (apiPlayers.data?.items ?? []).filter((p) => p.teamId === nationalTeam.id) : [];

  const usingReadModel = rmSize > 0;
  const usingApi = usingReadModel || (Boolean(nationalTeam) && teamPlayers.length > 0);
  const groups = usingReadModel ? rmGroups : usingApi ? buildSquad(teamPlayers, nationalTeam) : squad;
  const squadSize = usingReadModel ? rmSize : usingApi ? teamPlayers.length : 26;

  const allRm = usingReadModel ? [...readModel.goalkeepers, ...readModel.defenders, ...readModel.midfielders, ...readModel.forwards] : [];
  const totalValue = allRm.reduce((n, p) => n + (p.marketValue ?? 0), 0);
  const titles = readModel?.afconHistory?.length ?? 0;
  const fifa = readModel?.fifaRanking;

  return (
    <div>
      <PageHero
        style={{ background: "var(--bg2)" }}
        eyebrow={t("p5.sq.eyebrow")}
        title={usingApi ? `🦁 ${readModel?.teamName ?? nationalTeam.name}` : "🦁 Cameroon — Indomitable Lions"}
        subtitle={usingReadModel && readModel.coach
          ? `${t("p5.sq.coach", "Head coach")}: ${readModel.coach.name}${readModel.coach.nationality ? ` (${readModel.coach.nationality})` : ""}`
          : usingApi ? t("p5.sq.subLive", "National team squad registered on FAS.") : t("p5.sq.sub")}
        badges={usingApi ? (
          <>
            <Badge variant="green">{squadSize}</Badge>
            {fifa ? <Badge variant="gold">FIFA #{fifa}</Badge> : null}
            {titles > 0 ? <Badge variant="blue">{titles}× AFCON</Badge> : null}
          </>
        ) : (
          <><Badge variant="green">{t("p5.sq.b26")}</Badge><Badge variant="gold">FIFA #47</Badge><Badge variant="blue">{t("p5.sq.b5x")}</Badge></>
        )}
      />
      <div className="wrap">
        {nationalTeams.length > 1 && (
          <div style={{ maxWidth: 320, marginBottom: 14 }}>
            <select className="dash-select" aria-label="National team" value={nationalTeam?.id ?? ""} onChange={(e) => navigate(`/national-squad/${e.target.value}`)}>
              {nationalTeams.map((tm) => <option key={tm.id} value={tm.id}>{tm.name}</option>)}
            </select>
          </div>
        )}
        <div className="stat-grid sg4" style={{ marginBottom: 18 }}>
          <StatBox value={String(squadSize)} label={t("p5.sq.sSize")} variant="green" />
          {usingReadModel ? (
            <>
              <StatBox value={fifa ? `#${fifa}` : "—"} label="FIFA ranking" variant="gold" />
              <StatBox value={totalValue ? formatValue(totalValue) : "—"} label={t("p5.sq.sValue")} variant="white" />
              <StatBox value={String(titles)} label="AFCON titles" variant="blue" />
            </>
          ) : (
            <>
              <StatBox value="27.4" label={t("p5.sq.sAvgAge")} variant="gold" />
              <StatBox value="€210M" label={t("p5.sq.sValue")} variant="white" />
              <StatBox value="18" label={t("p5.sq.sAbroad")} variant="blue" />
            </>
          )}
        </div>

        <Card style={{ maxWidth: 820 }}>
          <CardHead title={usingApi ? t("p5.sq.squadTitle", "Full Squad") : t("p5.sq.fullSquad")} right={<Badge variant="green">{squadSize}</Badge>} />
          <div style={{ padding: "0 16px 8px" }}>
            {groups.map((group) => (
              <div key={group.pos}>
                <div className="squad-pos-lbl">{groupLabel(group.pos)}</div>
                {group.players.map((p) => (
                  <div className="squad-nation" key={p.id ?? p.num} onClick={() => navigate(p.id ? `/player/${p.id}` : "/player")}>
                    <div className="sn-pos">{group.pos}</div>
                    <div className="sn-num">{p.num}</div>
                    <div style={{ flex: 1 }}>
                      <div className={`sn-name ${p.star ? "green" : ""}`} style={p.star ? { color: "var(--green)" } : undefined}><IconText text={p.name} size={14} /></div>
                      <div className="sn-club"><IconText text={p.club} size={12} /></div>
                    </div>
                    <div className="sn-caps">{p.caps} {t("p5.sq.caps")}</div>
                    <div className="sn-val">{p.val}</div>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </Card>

        {latestCallUp && (
          <Card style={{ maxWidth: 820, marginTop: 16 }}>
            <CardHead
              title={`${t("p5.sq.latestCallUp", "Latest call-up")} · ${latestCallUp.title}`}
              right={<Badge variant="blue">{latestCallUp.players.length}</Badge>}
            />
            <div style={{ padding: "8px 16px 12px" }}>
              <div style={{ fontSize: 12, color: "var(--text3)", marginBottom: 8 }}>
                {[latestCallUp.competition, [toDateInput(latestCallUp.windowStart), toDateInput(latestCallUp.windowEnd)].filter(Boolean).join(" → ")].filter(Boolean).join(" · ")}
              </div>
              {[...latestCallUp.players].sort((a, b) => (a.shirtNumber ?? 99) - (b.shirtNumber ?? 99)).map((p) => (
                <div key={p.id} className="info-row" style={{ cursor: "pointer" }} onClick={() => navigate(`/player/${p.playerId}`)}>
                  <span className="ik">{p.shirtNumber ?? "—"}</span>
                  <span className="iv">{playerName(p.playerId)}{p.isCaptain ? " (C)" : ""}</span>
                </div>
              ))}
            </div>
          </Card>
        )}

        {usingReadModel && titles > 0 && (
          <Card style={{ maxWidth: 820, marginTop: 16 }}>
            <CardHead title={t("p5.sq.afconHistory", "AFCON history")} />
            <div style={{ padding: "8px 16px 12px" }}>
              {readModel.afconHistory.map((h, i) => (
                <div key={i} className="info-row"><span className="ik">{h.year ?? "—"}</span><span className="iv">{h.title}</span></div>
              ))}
            </div>
          </Card>
        )}
      </div>
    </div>
  );
};

export default NationalSquadPage;
