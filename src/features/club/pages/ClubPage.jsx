import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Card, CardHead, CardBody } from "../../../components/atoms/Card";
import Badge from "../../../components/atoms/Badge";
import InfoList from "../../../components/molecules/InfoList";
import { useTeams } from "../../teams/hooks/useTeams";
import { usePlayers } from "../../players/hooks/usePlayers";
import { fullName, positionGroup } from "../../../lib/entityFormat";
import { useMatches } from "../../matches/hooks/useMatches";
import { useMatchContext } from "../../matches/hooks/useMatchContext";
import { teamFixtures } from "../../matches/utils/matchHelpers";
import { useCurrentSeason, useTeamSeasonAverages } from "../../stats/hooks/useStats";

const GROUP_KEY = { GK: "Goalkeepers", DEF: "Defenders", MID: "Midfielders", FWD: "Strikers / Wingers" };

/** Agrupa la plantilla real en el mismo shape que el mock `squad`. */
const buildSquad = (roster) => {
  const obj = { Goalkeepers: [], Defenders: [], Midfielders: [], "Strikers / Wingers": [] };
  roster.forEach((p) => {
    obj[GROUP_KEY[positionGroup(p.position)]].push({ n: p.shirtNumber ?? "", name: fullName(p), pos: p.position, id: p.id });
  });
  return obj;
};

const fixtures = [
  { date: "May 12 · MD22", match: "Canon Yaoundé vs Coton Sport", score: "3–1", scoreV: "var(--green)" },
  { date: "May 5 · MD21", match: "Eding Sport vs Canon Yaoundé", score: "1–1", scoreV: "var(--gold)" },
  { date: "Apr 28 · MD20", match: "Canon Yaoundé vs Fovu Baham", score: "2–0", scoreV: "var(--green)" },
  { date: "May 19 · MD23 — NEXT", match: "PWD Bamenda vs Canon Yaoundé", score: "vs", scoreV: "var(--text3)", next: true },
];

const squad = {
  Goalkeepers: [{ n: 1, name: "René Mbida", pos: "GK" }, { n: 13, name: "Hilaire Mfede", pos: "GK" }],
  Defenders: [
    { n: 2, name: "Raoul Lélé", pos: "RB" }, { n: 3, name: "Jean-Claude Mfou", pos: "CB" },
    { n: 4, name: "Ernest Atangana", pos: "CB" }, { n: 5, name: "Boris Efon", pos: "LB" },
  ],
  Midfielders: [
    { n: 6, name: "Ernest Mabouka", pos: "CM" }, { n: 8, name: "Denis Onana Jr.", pos: "CM" }, { n: 14, name: "Guy Blaise Nkolo", pos: "DM" },
  ],
  "Strikers / Wingers": [
    { n: 9, name: "Stéphane Bahoken ★", pos: "ST", star: true }, { n: 10, name: "Patrick Ekeng Jr.", pos: "SS" },
    { n: 11, name: "Cédric Djim", pos: "LW" }, { n: 19, name: "Marc Ondoua", pos: "RW" },
  ],
};

const grpMap = {
  Goalkeepers: "grpGoalkeepers",
  Defenders: "grpDefenders",
  Midfielders: "grpMidfielders",
  "Strikers / Wingers": "grpStrikers",
};

const ClubPage = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();

  // API-first: primer equipo con plantilla; fallback al mock (Canon Yaoundé).
  const apiTeams = useTeams({ page: 1, limit: 300 });
  const apiPlayers = usePlayers({ page: 1, limit: 500 });
  const team = (apiTeams.data?.items ?? [])[0];
  const roster = team ? (apiPlayers.data?.items ?? []).filter((p) => p.teamId === team.id) : [];
  const usingApi = Boolean(team) && roster.length > 0;
  const clubName = usingApi ? team.name : "Canon Yaoundé";
  const squadToRender = usingApi ? buildSquad(roster) : squad;

  // Partidos y medias de temporada reales del equipo (solo en modo API).
  const apiMatches = useMatches({ page: 1, limit: 200 });
  const ctx = useMatchContext();
  const { season } = useCurrentSeason();
  const averages = useTeamSeasonAverages(usingApi ? season?.id : undefined, usingApi ? team.id : undefined).data;
  const fixturesToRender = usingApi ? teamFixtures(apiMatches.data?.items, team.id, ctx.teamName) : fixtures;

  return (
    <div>
      <div className="club-hero">
        <div className="clu-inner">
          <div className="clu-crest">⚽</div>
          <div>
            <div className="clu-name">{clubName}</div>
            <div className="clu-full">{t("pages.club.full")}</div>
            <div className="clu-meta">
              <div className="cm-item"><div className="cmi-lbl">{t("pages.club.mStadium")}</div><div className="cmi-val">Stade Ahmadou Ahidjo</div></div>
              <div className="cm-item"><div className="cmi-lbl">{t("pages.club.mCapacity")}</div><div className="cmi-val">38,500</div></div>
              <div className="cm-item"><div className="cmi-lbl">{t("pages.club.mTitles")}</div><div className="cmi-val gold">{t("pages.club.vTitles")}</div></div>
              <div className="cm-item"><div className="cmi-lbl">{t("pages.club.mPosition")}</div><div className="cmi-val green">{t("pages.club.vPosition")}</div></div>
            </div>
          </div>
        </div>
      </div>

      <div className="wrap">
        <div className="grid-2">
          <div>
            <Card style={{ marginBottom: 14 }}>
              <CardHead title={t("pages.club.details")} />
              <CardBody>
                <InfoList
                  rows={[
                    { k: t("pages.club.kPresident"), v: "Mbappé Léppé" },
                    { k: t("pages.club.kHeadCoach"), v: "Jean-Paul Akono 🇨🇲", vClassName: "gold", vStyle: { cursor: "pointer" }, onClick: () => navigate("/coach") },
                    { k: t("pages.club.kFounded"), v: "1930" },
                    { k: t("pages.club.kStadium"), v: "Stade Ahmadou Ahidjo" },
                    { k: t("pages.club.kCapacity"), v: "38,500" },
                    { k: t("pages.club.kHomeKit"), v: t("pages.club.vHomeKit") },
                    { k: t("pages.club.kAwayKit"), v: t("pages.club.vAwayKit") },
                    { k: t("pages.club.kWebsite"), v: "canonsportif.cm", vClassName: "blue" },
                    { k: t("pages.club.kAddress"), v: "BP 1621, Yaoundé, Cameroon" },
                    { k: t("pages.club.kTelephone"), v: "+237 2XX XXX XXXX" },
                  ]}
                />
              </CardBody>
            </Card>
            <Card>
              <CardHead title={t("pages.club.recentFixtures")} />
              <div>
                {fixturesToRender.length === 0 && <div className="dash-empty">{t("pages.club.noMatches", "No matches yet.")}</div>}
                {fixturesToRender.map((f, i) => (
                  <div key={i} onClick={f.id ? () => navigate(`/match/${f.id}`) : undefined} style={{ cursor: f.id ? "pointer" : undefined, padding: "10px 14px", display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: i < fixturesToRender.length - 1 ? "1px solid var(--border)" : "none" }}>
                    <div>
                      <div style={{ fontSize: 10, color: f.next ? "var(--green)" : "var(--text3)" }}>{f.date}</div>
                      <div style={{ fontSize: 12, fontWeight: 600, marginTop: 2 }}>{f.match}</div>
                    </div>
                    <div style={{ fontFamily: "var(--head)", fontSize: f.next ? 16 : 20, fontWeight: 800, color: f.scoreV }}>{f.score}</div>
                  </div>
                ))}
              </div>
            </Card>
            {usingApi && averages && averages.matchesCounted > 0 && (
              <Card style={{ marginTop: 14 }}>
                <CardHead title={`${t("pages.club.seasonAverages", "Season averages")} · ${season?.name ?? ""}`} />
                <CardBody>
                  <InfoList rows={[
                    { k: "Matches", v: String(averages.matchesCounted) },
                    { k: "Possession", v: averages.avgPossession == null ? "—" : `${averages.avgPossession.toFixed(1)}%` },
                    { k: "Shots", v: averages.avgTotalShots == null ? "—" : averages.avgTotalShots.toFixed(1) },
                    { k: "Shots on target", v: averages.avgShotsOnTarget == null ? "—" : averages.avgShotsOnTarget.toFixed(1) },
                    { k: "Corners", v: averages.avgCorners == null ? "—" : averages.avgCorners.toFixed(1) },
                  ]} />
                </CardBody>
              </Card>
            )}
          </div>

          <Card>
            <CardHead title={t("pages.club.squad")} right={<Badge variant="green">{t("pages.club.squadBadge")}</Badge>} />
            <CardBody>
              {Object.entries(squadToRender).map(([group, players], gi) => (
                players.length === 0 ? null :
                <div key={group}>
                  <div className="squad-pos-lbl" style={gi > 0 ? { marginTop: 8 } : undefined}>{t(`pages.club.${grpMap[group]}`)}</div>
                  {players.map((p) => (
                    <div
                      key={p.n}
                      className="player-row"
                      onClick={p.id ? () => navigate(`/player/${p.id}`) : undefined}
                      style={p.star ? { border: "1px solid var(--green-border)", borderRadius: 6, background: "rgba(0,212,106,.03)" } : undefined}
                    >
                      <span className={`pr-num ${p.star ? "green" : ""}`}>{p.n}</span>
                      <div className={`pr-name ${p.star ? "green" : ""}`}>{p.name}</div>
                      <span style={{ fontSize: 12 }}>🇨🇲</span>
                      <span className="pr-pos">{p.pos}</span>
                    </div>
                  ))}
                </div>
              ))}
            </CardBody>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default ClubPage;
