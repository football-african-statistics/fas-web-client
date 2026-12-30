import PropTypes from "prop-types";
import { useNavigate, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import MediaGallery from "../../media/components/MediaGallery";
import RelatedNews from "../../news/components/RelatedNews";
import Breadcrumb from "../../../components/molecules/Breadcrumb";
import { Card, CardHead } from "../../../components/atoms/Card";
import Badge from "../../../components/atoms/Badge";
import { useLiveStandings } from "../../realtime/hooks/useLiveStandings";
import { useStandingsRealtime } from "../../realtime/hooks/useStandingsRealtime";
import {
  useLeagueCompetition,
  useStandings,
  useTopScorers,
  useTopMinutesPlayers,
  useTopAssists,
  useTeamForm,
} from "../../competitions/hooks/useCompetitions";
import { toLeagueRow } from "../../competitions/utils/competitionHelpers";
import CompetitionStages from "../../competitions/components/CompetitionStages";
import { fullName } from "../../../lib/entityFormat";
import FavoriteStar from "../../favorites/components/FavoriteStar";
import Icon, { IconText } from "../../../components/atoms/Icon";

/* Contenido de demostración (MTN Elite One) mientras no haya una liga cargada en la API. */
const INITIAL_STANDINGS = [
  { pos: 1, posV: "g", logo: "⚽", bg: "rgba(255,220,0,.1)", name: "Canon Yaoundé", star: true, p: 22, w: 15, d: 4, l: 3, gf: 42, ga: 18, gd: "+24", gdV: "g", form: ["W", "W", "D", "W", "W"], pts: 49, hl: true },
  { pos: 2, posV: "g", logo: "🔵", bg: "rgba(72,149,239,.1)", name: "Coton Sport Garoua", p: 22, w: 13, d: 5, l: 4, gf: 38, ga: 22, gd: "+16", gdV: "g", form: ["W", "L", "W", "W", "D"], pts: 44 },
  { pos: 3, posV: "b", logo: "🟢", bg: "rgba(0,212,106,.1)", name: "Eding Sport FC", p: 22, w: 12, d: 5, l: 5, gf: 35, ga: 25, gd: "+10", gdV: "g", form: ["W", "W", "L", "D", "W"], pts: 41 },
  { pos: 4, posV: "b", logo: "🔴", bg: "rgba(230,57,70,.1)", name: "Fovu Club de Baham", p: 22, w: 11, d: 6, l: 5, gf: 31, ga: 28, gd: "+3", gdV: "g", form: ["D", "W", "W", "L", "D"], pts: 39 },
  { pos: 5, posV: "", logo: "🟣", bg: "rgba(120,80,200,.1)", name: "PWD Bamenda", p: 22, w: 10, d: 7, l: 5, gf: 28, ga: 26, gd: "+2", gdV: "", form: ["D", "W", "D", "W", "L"], pts: 37 },
  { pos: 6, posV: "", logo: "🟡", bg: "rgba(245,200,66,.1)", name: "UMS de Loum", p: 22, w: 9, d: 8, l: 5, gf: 26, ga: 24, gd: "+2", gdV: "", form: ["W", "L", "D", "D", "W"], pts: 35 },
  { pos: 7, posV: "", logo: "🟠", bg: "rgba(200,100,0,.1)", name: "Yong Sport Academy", p: 22, w: 8, d: 9, l: 5, gf: 22, ga: 21, gd: "+1", gdV: "", form: ["D", "W", "D", "L", "D"], pts: 33 },
  { pos: 8, posV: "", logo: "🟢", bg: "rgba(0,180,80,.1)", name: "Tonnerre de Yaoundé", p: 22, w: 8, d: 7, l: 7, gf: 25, ga: 28, gd: "-3", gdV: "r", form: ["L", "W", "D", "L", "W"], pts: 31 },
  { pos: 14, posV: "r", logo: "🔻", bg: "rgba(200,50,50,.1)", name: "Sable FC", releg: true, p: 22, w: 4, d: 5, l: 13, lV: "r", gf: 16, ga: 36, gd: "-20", gdV: "r", form: ["L", "L", "D", "L", "L"], pts: 17, ptsV: "red", dim: true },
];

const scorers = [
  { r: 1, gold: true, flag: "🇨🇲", name: "Stéphane Bahoken", team: "Canon Yaoundé", g: 17, dim: false },
  { r: 2, flag: "🇳🇬", name: "Emmanuel Eto", team: "Coton Sport", g: 13, dim: true },
  { r: 3, flag: "🇨🇲", name: "Joseph Embolo", team: "Eding Sport", g: 11, dim: true },
  { r: 4, flag: "🇨🇲", name: "Guy Fotso", team: "Fovu de Baham", g: 9, dim: true },
];

const minutes = [
  { r: 1, gold: true, flag: "🇨🇲", name: "René Mbida", team: "Canon · GK", v: "1,980", dim: false },
  { r: 2, flag: "🇨🇲", name: "Blaise Malong", team: "Coton · DEF", v: "1,942", dim: true },
  { r: 3, flag: "🇨🇲", name: "Sébastien Kalla", team: "Tonnerre · MID", v: "1,918", dim: true },
];

const FormPills = ({ form }) => (
  <div className="form-pills">
    {form.map((f, i) => (
      <span key={i} className={`fp ${f === "W" ? "fw" : f === "D" ? "fd" : "fl"}`}>{f}</span>
    ))}
  </div>
);

FormPills.propTypes = { form: PropTypes.arrayOf(PropTypes.string).isRequired };

/* Racha real de un equipo (teamForm). La API la da del más reciente al más
   antiguo; se invierte para pintar el más reciente a la derecha, como la demo. */
const ApiFormPills = ({ stageId, teamId }) => {
  const form = useTeamForm(stageId, teamId).data?.form ?? "";
  return <FormPills form={form.split("").reverse()} />;
};

ApiFormPills.propTypes = { stageId: PropTypes.string.isRequired, teamId: PropTypes.string.isRequired };

const LeaguePage = () => {
  const navigate = useNavigate();
  const { t: tr } = useTranslation();
  // FAS-024 — la tabla se actualiza "en tiempo real" (mock) y resalta el cambio.
  // Para una liga real se usa la suscripción WebSocket de standings.

  // API-first: liga de /league/:competitionId (o la primera liga nacional activa
  // de primera división) con su fase de liga; fallback a la demo de Elite One.
  const { competitionId } = useParams();
  const { competition, stages } = useLeagueCompetition(competitionId);
  const stage = stages.find((s) => s.stageType === "ROUND_ROBIN") ?? stages[0];
  const apiStandings = useStandings(stage?.id);
  const apiScorers = useTopScorers(stage?.id, { limit: 5 });
  const apiMinutes = useTopMinutesPlayers(stage?.id, { limit: 3 });
  const apiAssists = useTopAssists(stage?.id, { limit: 5 });
  // Una competición real siempre se muestra con sus datos (aunque todavía no
  // tenga standings); la demo solo aparece cuando no hay competición en la API.
  const usingApi = Boolean(competition);
  // Copas e híbridas sin página propia (p. ej. copas nacionales): se pintan sus fases.
  const isCup = usingApi && competition.competitionType !== "LEAGUE";

  // FAS-024: la demo sigue usando el simulador; la liga real usa la
  // suscripción WebSocket de standingsUpdated.
  const { rows: liveRows, changed } = useLiveStandings(INITIAL_STANDINGS, {
    enabled: !usingApi,
  });
  const realtime = useStandingsRealtime(stage?.id, {
    enabled: usingApi && !isCup,
  });

  const total = apiStandings.data?.length ?? 0;
  const standings = usingApi
    ? (apiStandings.data ?? []).map((r) => toLeagueRow(r, {
      teamName: r.team?.name,
      promotionSpots: stage?.promotionSpots,
      relegationSpots: stage?.relegationSpots,
      total,
    }))
    : liveRows;
  const scorersToRender = usingApi
    ? (apiScorers.data ?? []).map((s) => ({
      r: s.position, gold: s.position === 1, flag: "⚽", playerId: s.playerId,
      name: fullName(s.player) || "—", team: s.team?.name ?? "—", g: s.goals, dim: s.position > 1,
    }))
    : scorers;
  const minutesToRender = usingApi
    ? (apiMinutes.data ?? []).map((m) => ({
      r: m.position, gold: m.position === 1, flag: "⏱",
      name: fullName(m.player) || "—", team: m.team?.name ?? "—", v: m.minutes.toLocaleString("en-US"), dim: m.position > 1,
    }))
    : minutes;
  const assistsToRender = usingApi
    ? (apiAssists.data ?? []).map((a) => ({
      r: a.position, gold: a.position === 1, flag: "🎯", playerId: a.playerId,
      name: fullName(a.player) || "—", team: a.team?.name ?? "—", v: a.assists, dim: a.position > 1,
    }))
    : [];
  if (isCup) {
    const cupScorers = (apiScorers.data ?? []).map((x) => ({
      r: x.position, gold: x.position === 1, playerId: x.playerId,
      name: fullName(x.player) || "—", team: x.team?.name ?? "—", g: x.goals,
    }));
    return (
      <div>
        <Breadcrumb items={[{ label: competition.countryCode ?? "—" }, { label: competition.name }]} />
        <div className="wrap">
          <div style={{ fontFamily: "var(--head)", fontSize: 22, fontWeight: 800, marginBottom: 16 }}>{competition.name}</div>
          {stages.length > 0
            ? <CompetitionStages stages={stages} />
            : <div className="dash-empty">{tr("pages.league.noStages", "No stages for this competition yet.")}</div>}
          {cupScorers.length > 0 && (
            <Card style={{ marginTop: 16, maxWidth: 420 }}>
              <CardHead title={tr("pages.league.topScorers")} />
              <div style={{ padding: "4px 14px" }}>
                {cupScorers.map((s) => (
                  <div className="scorer-row" key={s.r}>
                    <div className={`sc-rank ${s.gold ? "gold" : ""}`}>{s.r}</div>
                    <div className="sc-info">
                      <div className="sc-name" style={{ cursor: "pointer" }} onClick={() => navigate(`/player/${s.playerId}`)}>{s.name}</div>
                      <div className="sc-team">{s.team}</div>
                    </div>
                    <div><div className="sc-goals">{s.g}</div><div className="sc-sub">{tr("pages.league.goals")}</div></div>
                  </div>
                ))}
              </div>
            </Card>
          )}
        </div>
      </div>
    );
  }

  return (
    <div>
      <Breadcrumb items={[
        usingApi ? { label: competition.countryCode ?? "—" } : { label: "🇨🇲 Cameroon", to: "/country" },
        { label: usingApi ? competition.name : "MTN Elite One" },
        { label: tr("pages.league.bcStandings") },
      ]} />
      <div className="wrap">
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
          <div>
            <div style={{ fontFamily: "var(--head)", fontSize: 22, fontWeight: 800 }}>{usingApi ? competition.name : tr("pages.league.header")}</div>
            <div style={{ fontSize: "var(--fs-sm)", color: "var(--text3)" }}>
              {usingApi ? stage?.name ?? tr("pages.league.noStages", "No stages for this competition yet.") : tr("pages.league.sub")}
            </div>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            {usingApi && (
              <FavoriteStar
                kind="league"
                refId={`/league/${competition.id}`}
                to={`/league/${competition.id}`}
                label={competition.name}
                competitionId={competition.id}
                size={22}
              />
            )}
            {usingApi ? (
              <span
                role="status"
                aria-live="polite"
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 5,
                  fontSize: "var(--fs-xs)",
                  fontWeight: 800,
                  color: realtime.isConnected ? "var(--green)" : "var(--text3)",
                  textTransform: "uppercase",
                  letterSpacing: ".5px",
                }}
              >
                <span
                  style={{
                    width: 8,
                    height: 8,
                    borderRadius: "50%",
                    background: realtime.isConnected ? "var(--green)" : "var(--text3)",
                    display: "inline-block",
                  }}
                />
                {realtime.isConnected
                  ? tr("pages.league.live", "Live")
                  : tr("pages.league.offline", "Offline")}
                {realtime.lastUpdate && ` · ${tr("pages.league.updatedNow", "updated now")}`}
              </span>
            ) : (
              <>
                <span style={{ display: "inline-flex", alignItems: "center", gap: 5, fontSize: "var(--fs-xs)", fontWeight: 800, color: "var(--red)", textTransform: "uppercase", letterSpacing: ".5px" }}>
                  <span style={{ width: 8, height: 8, borderRadius: "50%", background: "var(--red)", display: "inline-block" }} /> Live
                </span>
                <Badge variant="gold">MD 22</Badge>
              </>
            )}
          </div>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 300px", gap: 16 }}>
          <div>
            <Card
                data-testid="standings-card"
                style={{
                  marginBottom: 16,
                  transition: "box-shadow .35s ease",
                  boxShadow: realtime.highlight
                    ? "0 0 0 2px var(--green)"
                    : undefined,
                }}
              >
              <table>
                <thead>
                  <tr>
                    <th style={{ width: 28 }}>#</th><th>{tr("pages.league.thClub")}</th>
                    <th className="c">P</th><th className="c">W</th><th className="c">D</th><th className="c">L</th>
                    <th className="c">GF</th><th className="c">GA</th><th className="c">GD</th>
                    <th className="c">{tr("pages.league.thForm")}</th><th className="r">Pts</th>
                  </tr>
                </thead>
                <tbody>
                  {standings.map((t) => (
                    <tr
                      key={t.id ?? t.name}
                      className={t.hl ? "hl" : ""}
                      style={!usingApi && t.name === changed ? { background: "rgba(0,212,106,.14)", transition: "background .4s" } : t.dim ? { opacity: 0.65 } : undefined}
                      onClick={() => navigate(usingApi ? `/club?team=${t.id}` : "/club")}
                    >
                      <td><span className={`pos ${t.posV}`}>{t.pos}</span></td>
                      <td>
                        <div className="team-cell">
                          <div className="t-logo" style={{ background: t.bg }}><Icon name={t.logo} size={18} /></div>
                          <div>
                            <div className="t-name">{t.name} {t.star && <span className="gold" style={{ fontSize: "var(--fs-2xs)" }}><Icon name="★" size={12} /></span>}</div>
                            {t.releg && <div style={{ fontSize: "var(--fs-2xs)", color: "var(--red)" }}>{tr("pages.league.relegationZone")}</div>}
                          </div>
                        </div>
                      </td>
                      <td className="c"><span className="mn">{t.p}</span></td>
                      <td className="c"><span className="mn g">{t.w}</span></td>
                      <td className="c"><span className="mn">{t.d}</span></td>
                      <td className="c"><span className={`mn ${t.lV || ""}`}>{t.l}</span></td>
                      <td className="c"><span className="mn">{t.gf}</span></td>
                      <td className="c"><span className="mn">{t.ga}</span></td>
                      <td className="c"><span className={`mn ${t.gdV}`}>{t.gd}</span></td>
                      <td className="c">
                        {usingApi ? <ApiFormPills stageId={stage.id} teamId={t.id} /> : <FormPills form={t.form} />}
                      </td>
                      <td className="r"><span className={`pts ${t.ptsV || ""}`}>{t.pts}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div style={{ padding: "10px 14px", borderTop: "1px solid var(--border)", display: "flex", gap: 16 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 5, fontSize: "var(--fs-xs)", color: "var(--text3)" }}><span style={{ width: 8, height: 8, borderRadius: 2, background: "rgba(0,212,106,.3)", display: "inline-block" }} />CAF CL</div>
                <div style={{ display: "flex", alignItems: "center", gap: 5, fontSize: "var(--fs-xs)", color: "var(--text3)" }}><span style={{ width: 8, height: 8, borderRadius: 2, background: "rgba(72,149,239,.3)", display: "inline-block" }} />CAF Conf</div>
                <div style={{ display: "flex", alignItems: "center", gap: 5, fontSize: "var(--fs-xs)", color: "var(--text3)" }}><span style={{ width: 8, height: 8, borderRadius: 2, background: "rgba(230,57,70,.2)", display: "inline-block" }} />{tr("pages.league.legendRelegation")}</div>
              </div>
            </Card>
          </div>

          <div>
            <Card style={{ marginBottom: 12 }}>
              <CardHead title={tr("pages.league.topScorers")} />
              <div style={{ padding: "4px 14px" }}>
                {scorersToRender.map((s) => (
                  <div className="scorer-row" key={s.r}>
                    <div className={`sc-rank ${s.gold ? "gold" : ""}`}>{s.r}</div>
                    <div className="av"><IconText text={s.flag} size={16} /></div>
                    <div className="sc-info">
                      <div className="sc-name" style={{ cursor: "pointer" }} onClick={() => navigate(s.playerId ? `/player/${s.playerId}` : "/player")}>{s.name}</div>
                      <div className="sc-team">{s.team}</div>
                    </div>
                    <div><div className={`sc-goals ${s.dim ? "dim" : ""}`}>{s.g}</div><div className="sc-sub">{tr("pages.league.goals")}</div></div>
                  </div>
                ))}
              </div>
            </Card>
            {assistsToRender.length > 0 && (
              <Card style={{ marginBottom: 12 }}>
                <CardHead title={tr("pages.league.topAssists")} />
                <div style={{ padding: "4px 14px" }}>
                  {assistsToRender.map((a) => (
                    <div className="scorer-row" key={a.r}>
                      <div className={`sc-rank ${a.gold ? "gold" : ""}`}>{a.r}</div>
                      <div className="av"><IconText text={a.flag} size={16} /></div>
                      <div className="sc-info">
                        <div className="sc-name" style={{ cursor: "pointer" }} onClick={() => navigate(`/player/${a.playerId}`)}>{a.name}</div>
                        <div className="sc-team">{a.team}</div>
                      </div>
                      <div><div className={`sc-goals ${a.dim ? "dim" : ""}`}>{a.v}</div><div className="sc-sub">{tr("pages.league.assists")}</div></div>
                    </div>
                  ))}
                </div>
              </Card>
            )}
            <Card>
              <CardHead title={tr("pages.league.mostMinutes")} />
              <div style={{ padding: "4px 14px" }}>
                {minutesToRender.map((m) => (
                  <div className="scorer-row" key={m.r}>
                    <div className={`sc-rank ${m.gold ? "gold" : ""}`}>{m.r}</div>
                    <div className="av"><IconText text={m.flag} size={16} /></div>
                    <div className="sc-info"><div className="sc-name">{m.name}</div><div className="sc-team">{m.team}</div></div>
                    <div><div className={`sc-goals ${m.dim ? "dim" : ""}`} style={{ fontSize: 18 }}>{m.v}</div><div className="sc-sub">{tr("pages.league.min")}</div></div>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </div>
        {usingApi && (
          <div style={{ marginTop: 14 }}>
            <MediaGallery ownerType="COMPETITION" ownerId={competition.id} hideWhenEmpty />
            <div style={{ marginTop: 14 }} />
            <RelatedNews entityType="COMPETITION" entityId={competition.id} />
          </div>
        )}
      </div>
    </div>
  );
};

export default LeaguePage;
