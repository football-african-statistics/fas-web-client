import PropTypes from "prop-types";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Card, CardHead, CardBody } from "../../../components/atoms/Card";
import Badge from "../../../components/atoms/Badge";
import InfoList from "../../../components/molecules/InfoList";
import PageHero from "../../../components/molecules/PageHero";
import { useTeams } from "../../teams/hooks/useTeams";
import { usePlayers } from "../../players/hooks/usePlayers";
import { useCoaches } from "../../coaching/hooks/useCoaching";
import { useFederations } from "../../governance/hooks/useGovernance";
import { fullName, positionGroup, formatValue, ageFromDob } from "../../../lib/entityFormat";
import { useMatches, useFixtures } from "../../matches/hooks/useMatches";
import { useMatchContext } from "../../matches/hooks/useMatchContext";
import { teamFixtures } from "../../matches/utils/matchHelpers";
import { useStages, useCompetitions, useStandings, useTeamForm } from "../../competitions/hooks/useCompetitions";
import { useCurrentSeason, useTeamSeasonAverages } from "../../stats/hooks/useStats";

const GROUP_KEY = { GK: "Goalkeepers", DEF: "Defenders", MID: "Midfielders", FWD: "Strikers / Wingers" };

/** Agrupa la plantilla real en el mismo shape que el mock `squad`. */
const buildSquad = (roster) => {
  const obj = { Goalkeepers: [], Defenders: [], Midfielders: [], "Strikers / Wingers": [] };
  [...roster].sort((a, b) => (a.shirtNumber ?? 99) - (b.shirtNumber ?? 99)).forEach((p) => {
    obj[GROUP_KEY[positionGroup(p.position)]].push({
      n: p.shirtNumber ?? "", name: fullName(p), pos: p.position, id: p.id,
      nat: p.nationality, value: p.marketValue, star: p.isCaptain,
    });
  });
  return obj;
};

/* Contenido de demostración (Canon Yaoundé) mientras la API no tenga equipos. */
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

/*
 * Estadio e identidad del club: la API no tiene estos campos en TeamType.
 * Se muestran como datos de ejemplo (con badge "Demo") hasta que el backend los exponga.
 */
const demoIdentityRows = (t) => [
  { k: t("pages.club.kPresident"), v: "Mbappé Léppé" },
  { k: t("pages.club.kFounded"), v: "1930" },
  { k: t("pages.club.kStadium"), v: "Stade Ahmadou Ahidjo" },
  { k: t("pages.club.kCapacity"), v: "38,500" },
  { k: t("pages.club.kHomeKit"), v: t("pages.club.vHomeKit") },
  { k: t("pages.club.kAwayKit"), v: t("pages.club.vAwayKit") },
  { k: t("pages.club.kWebsite"), v: "canonsportif.cm", vClassName: "blue" },
  { k: t("pages.club.kAddress"), v: "BP 1621, Yaoundé, Cameroon" },
];

const grpMap = {
  Goalkeepers: "grpGoalkeepers",
  Defenders: "grpDefenders",
  Midfielders: "grpMidfielders",
  "Strikers / Wingers": "grpStrikers",
};

const initials = (name) => String(name ?? "").split(/\s+/).map((w) => w[0]).join("").slice(0, 3).toUpperCase();

const Crest = ({ team }) => (
  <div className="clu-crest" style={{ overflow: "hidden", fontSize: team.logoUrl ? undefined : 22, fontWeight: 900 }}>
    {team.logoUrl ? <img src={team.logoUrl} alt={team.name} style={{ width: "100%", height: "100%", objectFit: "contain" }} /> : initials(team.name)}
  </div>
);

Crest.propTypes = { team: PropTypes.shape({ name: PropTypes.string, logoUrl: PropTypes.string }).isRequired };

/** Plantilla agrupada por línea (real o demo). */
const SquadCard = ({ groups, badge }) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  return (
    <Card>
      <CardHead title={t("pages.club.squad")} right={<Badge variant="green">{badge}</Badge>} />
      <CardBody>
        {Object.entries(groups).map(([group, players], gi) => (
          players.length === 0 ? null :
          <div key={group}>
            <div className="squad-pos-lbl" style={gi > 0 ? { marginTop: 8 } : undefined}>{t(`pages.club.${grpMap[group]}`)}</div>
            {players.map((p) => (
              <div
                key={p.id ?? p.n}
                className="player-row"
                onClick={p.id ? () => navigate(`/player/${p.id}`) : undefined}
                style={p.star ? { border: "1px solid var(--green-border)", borderRadius: 6, background: "rgba(0,212,106,.03)" } : undefined}
              >
                <span className={`pr-num ${p.star ? "green" : ""}`}>{p.n}</span>
                <div className={`pr-name ${p.star ? "green" : ""}`}>{p.name}{p.id && p.star ? " (C)" : ""}</div>
                <span style={{ fontSize: 11, color: "var(--text3)" }}>{p.id ? (p.nat ?? "") : "🇨🇲"}</span>
                {p.id && p.value ? <span className="mn gold" style={{ fontSize: 11 }}>{formatValue(p.value)}</span> : null}
                <span className="pr-pos">{p.pos}</span>
              </div>
            ))}
          </div>
        ))}
      </CardBody>
    </Card>
  );
};

SquadCard.propTypes = { groups: PropTypes.object.isRequired, badge: PropTypes.node };

/** Últimos partidos y próximo partido (real o demo). */
const FixturesCard = ({ rows }) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  return (
    <Card>
      <CardHead title={t("pages.club.recentFixtures")} />
      <div>
        {rows.length === 0 && <div className="dash-empty">{t("pages.club.noMatches", "No matches yet.")}</div>}
        {rows.map((f, i) => (
          <div key={i} onClick={f.id ? () => navigate(`/match/${f.id}`) : undefined} style={{ cursor: f.id ? "pointer" : undefined, padding: "10px 14px", display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: i < rows.length - 1 ? "1px solid var(--border)" : "none" }}>
            <div>
              <div style={{ fontSize: 10, color: f.next ? "var(--green)" : "var(--text3)" }}>{f.date}</div>
              <div style={{ fontSize: 12, fontWeight: 600, marginTop: 2 }}>{f.match}</div>
            </div>
            <div style={{ fontFamily: "var(--head)", fontSize: f.next ? 16 : 20, fontWeight: 800, color: f.scoreV }}>{f.score}</div>
          </div>
        ))}
      </div>
    </Card>
  );
};

FixturesCard.propTypes = { rows: PropTypes.array.isRequired };

/* ─────────────── Ficha real de un club ─────────────── */

/** Fase de liga/grupos en la que juega el equipo, deducida de sus partidos (Match → Fixture → Stage). */
const useTeamStage = (teamId) => {
  const matches = useMatches({ page: 1, limit: 1000 });
  const fixturesList = useFixtures({ page: 1, limit: 500 });
  const stages = useStages({ page: 1, limit: 200 });
  const competitions = useCompetitions({ page: 1, limit: 200 });
  const fixtureById = new Map((fixturesList.data?.items ?? []).map((f) => [f.id, f]));
  const stageById = new Map((stages.data?.items ?? []).map((s) => [s.id, s]));
  const teamStages = (matches.data?.items ?? [])
    .filter((m) => m.homeTeamId === teamId || m.awayTeamId === teamId)
    .map((m) => stageById.get(fixtureById.get(m.fixtureId)?.stageId))
    .filter(Boolean);
  const stage = teamStages.find((s) => s.stageType !== "KNOCKOUT") ?? teamStages[0] ?? null;
  const competition = stage ? (competitions.data?.items ?? []).find((c) => c.id === stage.competitionId) : null;
  return { stage, competition, matches: matches.data?.items ?? [] };
};

const ApiClubView = ({ team }) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const players = usePlayers({ page: 1, limit: 1000 });
  const coaches = useCoaches({ page: 1, limit: 500 });
  const federations = useFederations({ page: 1, limit: 300 });
  const ctx = useMatchContext();
  const { season } = useCurrentSeason();
  const averages = useTeamSeasonAverages(season?.id, team.id).data;
  const { stage, competition, matches } = useTeamStage(team.id);
  const standings = useStandings(stage?.id).data ?? [];
  const form = useTeamForm(stage?.id, team.id).data?.form ?? "";

  const roster = (players.data?.items ?? []).filter((p) => p.teamId === team.id);
  const coach = (coaches.data?.items ?? []).find((c) => c.currentTeamId === team.id);
  const federation = (federations.data?.items ?? []).find((f) => f.id === team.federationId);
  const standing = standings.find((s) => s.teamId === team.id);
  const squadValue = roster.reduce((n, p) => n + (p.marketValue ?? 0), 0);
  const ages = roster.map((p) => ageFromDob(p.dateOfBirth)).filter((a) => a != null);
  const avgAge = ages.length ? (ages.reduce((a, b) => a + b, 0) / ages.length).toFixed(1) : "—";
  const foreigners = new Set(roster.map((p) => p.nationality).filter(Boolean)).size;
  const fixturesRows = teamFixtures(matches, team.id, ctx.teamName);

  const details = [
    { k: t("pages.club.kFederation", "Federation"), v: federation?.name ?? "—" },
    { k: t("pages.club.kCompetition", "Competition"), v: competition?.name ?? "—", vClassName: competition ? "blue" : undefined, vStyle: competition ? { cursor: "pointer" } : undefined, onClick: competition ? () => navigate(`/league/${competition.id}`) : undefined },
    { k: t("pages.club.kHeadCoach"), v: coach ? fullName(coach) : "—", vClassName: coach ? "gold" : undefined, vStyle: coach ? { cursor: "pointer" } : undefined, onClick: coach ? () => navigate(`/coach?coach=${coach.id}`) : undefined },
    { k: t("pages.club.kCategory", "Category"), v: team.teamGender ?? "—" },
    { k: t("pages.club.kSquadSize", "Squad size"), v: String(roster.length) },
    { k: t("pages.club.kAvgAge", "Average age"), v: avgAge },
    { k: t("pages.club.kNationalities", "Nationalities"), v: String(foreigners) },
    { k: t("pages.club.kSquadValue", "Squad value"), v: squadValue ? formatValue(squadValue) : "—", vClassName: squadValue ? "gold" : undefined },
  ];
  if (team.isNationalTeam) details.push({ k: "FIFA ranking", v: team.fifaRanking ? `#${team.fifaRanking}` : "—" });

  return (
    <div>
      <div className="club-hero">
        <div className="clu-inner">
          <Crest team={team} />
          <div>
            <div className="clu-name">{team.name}</div>
            <div className="clu-full">{[federation?.name, competition?.name].filter(Boolean).join(" · ") || "—"}</div>
            <div className="clu-meta">
              <div className="cm-item"><div className="cmi-lbl">{t("pages.club.mPosition")}</div><div className="cmi-val green">{standing ? `#${standing.position} · ${standing.points} pts` : "—"}</div></div>
              <div className="cm-item"><div className="cmi-lbl">{t("pages.club.mRecord", "W-D-L")}</div><div className="cmi-val">{standing ? `${standing.won}-${standing.drawn}-${standing.lost}` : "—"}</div></div>
              <div className="cm-item"><div className="cmi-lbl">{t("pages.club.mForm", "Form")}</div>
                <div className="cmi-val">
                  {form ? (
                    <span className="form-pills">
                      {form.split("").reverse().map((f, i) => <span key={i} className={`fp ${f === "W" ? "fw" : f === "D" ? "fd" : "fl"}`}>{f}</span>)}
                    </span>
                  ) : "—"}
                </div>
              </div>
              <div className="cm-item"><div className="cmi-lbl">{t("pages.club.kSquadValue", "Squad value")}</div><div className="cmi-val gold">{squadValue ? formatValue(squadValue) : "—"}</div></div>
            </div>
          </div>
        </div>
      </div>

      <div className="wrap">
        <div style={{ marginBottom: 12 }}>
          <Link to="/club" style={{ fontSize: 12, color: "var(--blue)" }}>← {t("pages.club.allClubs", "All clubs")}</Link>
        </div>
        <div className="grid-2">
          <div>
            <Card style={{ marginBottom: 14 }}>
              <CardHead title={t("pages.club.details")} />
              <CardBody><InfoList rows={details} /></CardBody>
            </Card>
            <Card style={{ marginBottom: 14 }}>
              <CardHead
                title={t("pages.club.identity", "Stadium & identity")}
                right={<Badge variant="dim" title={t("demo.hint", "Sample content until the API provides this data")}>{t("demo.badge", "Demo data")}</Badge>}
              />
              <CardBody><InfoList rows={demoIdentityRows(t)} /></CardBody>
            </Card>
            <FixturesCard rows={fixturesRows} />
            {averages && averages.matchesCounted > 0 && (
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
          {roster.length > 0 ? (
            <SquadCard groups={buildSquad(roster)} badge={roster.length} />
          ) : (
            <Card>
              <CardHead title={t("pages.club.squad")} />
              <div className="dash-empty">{players.isLoading ? "Loading…" : t("pages.club.noPlayers", "No players registered with this club yet.")}</div>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
};

ApiClubView.propTypes = { team: PropTypes.object.isRequired };

/* ─────────────── Directorio de clubes ─────────────── */

const ClubsDirectory = ({ teams }) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const players = usePlayers({ page: 1, limit: 1000 });
  const federations = useFederations({ page: 1, limit: 300 });
  const fedName = (id) => (federations.data?.items ?? []).find((f) => f.id === id)?.name;
  const rosterOf = (id) => (players.data?.items ?? []).filter((p) => p.teamId === id);
  const clubs = teams.filter((tm) => !tm.isNationalTeam).sort((a, b) => a.name.localeCompare(b.name));

  return (
    <div>
      <PageHero
        eyebrow={t("pages.club.directoryEyebrow", "Clubs")}
        title={`🏟 ${t("pages.club.directoryTitle", "Clubs Directory")}`}
        subtitle={`${clubs.length} ${t("pages.club.directorySub", "clubs registered on FAS")}`}
      />
      <div className="wrap">
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(240px,1fr))", gap: 12 }}>
          {clubs.map((tm) => {
            const roster = rosterOf(tm.id);
            const value = roster.reduce((n, p) => n + (p.marketValue ?? 0), 0);
            return (
              <Card key={tm.id} style={{ cursor: "pointer" }} onClick={() => navigate(`/club?team=${tm.id}`)}>
                <CardBody>
                  <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
                    <div style={{ width: 44, height: 44, borderRadius: 8, background: "var(--bg3)", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 900, overflow: "hidden" }}>
                      {tm.logoUrl ? <img src={tm.logoUrl} alt="" style={{ width: "100%", height: "100%", objectFit: "contain" }} /> : initials(tm.name)}
                    </div>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontWeight: 800 }}>{tm.name}</div>
                      <div style={{ fontSize: 11, color: "var(--text3)" }}>{fedName(tm.federationId) ?? "—"}</div>
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: 6, marginTop: 10, flexWrap: "wrap" }}>
                    <Badge variant="green">{roster.length} {t("pages.club.playersShort", "players")}</Badge>
                    {value ? <Badge variant="gold">{formatValue(value)}</Badge> : null}
                    {tm.teamGender && tm.teamGender !== "MASCULINE" ? <Badge variant="blue">{tm.teamGender}</Badge> : null}
                  </div>
                </CardBody>
              </Card>
            );
          })}
        </div>
      </div>
    </div>
  );
};

ClubsDirectory.propTypes = { teams: PropTypes.array.isRequired };

/* ─────────────── Demo (sin equipos en la API) ─────────────── */

const MockClubView = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  return (
    <div>
      <div className="club-hero">
        <div className="clu-inner">
          <div className="clu-crest">⚽</div>
          <div>
            <div className="clu-name">Canon Yaoundé</div>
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
                    { k: t("pages.club.kHeadCoach"), v: "Jean-Paul Akono 🇨🇲", vClassName: "gold", vStyle: { cursor: "pointer" }, onClick: () => navigate("/coach") },
                    ...demoIdentityRows(t),
                  ]}
                />
              </CardBody>
            </Card>
            <FixturesCard rows={fixtures} />
          </div>
          <SquadCard groups={squad} badge={t("pages.club.squadBadge")} />
        </div>
      </div>
    </div>
  );
};

/**
 * Clubes. API-first:
 * - `/club?team=<id>`: ficha real del club (federación, competición y posición,
 *   racha, entrenador, valor y edad media de la plantilla, partidos y medias).
 *   La API no tiene estadio, fundación, presidente ni web del club: se muestran
 *   datos de ejemplo marcados como demo hasta que el backend los exponga.
 * - `/club`: directorio de clubes reales (sin selecciones).
 * - Sin equipos en la API: ficha de demostración (Canon Yaoundé).
 */
const ClubPage = () => {
  const [params] = useSearchParams();
  const apiTeams = useTeams({ page: 1, limit: 500 });
  const teams = apiTeams.data?.items ?? [];
  const wanted = params.get("team");
  const team = wanted ? teams.find((tm) => tm.id === wanted) : null;

  if (team) return <ApiClubView team={team} />;
  if (teams.length > 0) return <ClubsDirectory teams={teams} />;
  return <MockClubView />;
};

export default ClubPage;
