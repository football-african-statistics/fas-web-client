import { useState } from "react";
import PropTypes from "prop-types";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Card, CardHead, CardBody } from "../../../components/atoms/Card";
import Badge from "../../../components/atoms/Badge";
import ClubCrest from "../../country/components/ClubCrest";
import { Silhouette } from "../../country/components/PlayerTile";
import { PitchBase } from "../../country/components/ClubHeader";
import { formationOf, pitchSlotOf, rngOf } from "../../country/data/clubMatches";
import { findClub, clubSlug } from "../../country/data/countryLeagues";
import { formatEuros } from "../../country/data/clubProfile";
import { EXTRA_STATS } from "../data/playerProfile";
import { playerEvents } from "../data/playerSeason";
import { playerHighlights, clipsDuration } from "../data/playerHighlights";
import MatchesTable from "../../country/components/MatchesTable";
import VideoLink from "../../../components/atoms/VideoLink";
import HeatmapPitch from "./HeatmapPitch";
import { matchHeatmapPoints } from "../data/playerHeatmap";

const RES = { W: "fw", D: "fd", L: "fl" };
const playedShape = PropTypes.arrayOf(PropTypes.object);

/** Rival y condición (local / visitante) de un partido visto desde el club del jugador. */
const Opponent = ({ x, iso }) => {
  const them = x.home ? x.m.away : x.m.home;
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 6, minWidth: 0 }}>
      <span style={{ fontSize: "var(--fs-xs)", color: "var(--text3)", width: 18 }}>{x.home ? "vs" : "@"}</span>
      <ClubCrest iso={iso} name={them.club ?? them.team} size={16} />
      <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{them.team}</span>
    </span>
  );
};
Opponent.propTypes = { x: PropTypes.object.isRequired, iso: PropTypes.string.isRequired };

const ratingColor = (r) => (r >= 7.5 ? "var(--green)" : r >= 6.5 ? "var(--gold)" : r >= 6 ? "var(--text2)" : "var(--red)");

/**
 * Partidos completos del jugador (MatchesTable): filtros de fechas, rival,
 * resultado, rol y casa/fuera; en "Más filtros", minutos, aportación y nota.
 * Cada fila se despliega con su detalle en el partido y lleva el icono 🎬.
 */
export const PlayerMatchesTab = ({ played, name, club, pos, iso, clubPath }) => {
  const { t, i18n } = useTranslation();
  if (!played.length) return <div className="dash-empty">{t("player.noApps", "No appearances this season.")}</div>;
  const items = played.map((x) => ({ ...x, id: x.m.id, date: String(x.m.date), opponent: (x.home ? x.m.away : x.m.home).team }));
  const num = (k, aria, label) => ({ id: k, label, aria, className: "c", sort: (x) => x[k], render: (x) => <span className="mn">{x[k] || "—"}</span> });
  return (
    <MatchesTable
      title={`🗓 ${t("player.tabs.matches", "Full matches")}`}
      items={items}
      columns={[
        { id: "date", label: t("player.col.date", "Date"), sort: (x) => x.date, render: (x) => <span className="mn" style={{ fontSize: "var(--fs-sm)" }}>{new Date(x.m.date).toLocaleDateString(i18n.language, { day: "numeric", month: "short", year: "2-digit" })}</span> },
        { id: "opponent", label: t("player.col.opponent", "Opponent"), sort: (x) => x.opponent, render: (x) => <Opponent x={x} iso={iso} /> },
        {
          id: "result", label: t("player.col.result", "Result"), className: "c", sort: (x) => MatchesTable.resultOrder(x.result),
          render: (x) => (
            <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
              <span className={`fp ${RES[x.result]}`}>{t(`pages.countryClub.res.${x.result}`, x.result)}</span>
              <span className="mn" style={{ fontWeight: 800 }}>{x.m.home.score} – {x.m.away.score}</span>
            </span>
          ),
        },
        { id: "role", label: t("player.col.role", "Role"), className: "c", sort: (x) => (x.starter ? 1 : 0), render: (x) => <span style={{ fontSize: "var(--fs-sm)" }}>{x.starter ? t("player.starter", "Starter") : t("player.sub", "Sub")}</span> },
        { id: "min", label: t("player.col.min", "Min"), className: "c", sort: (x) => x.minutes, render: (x) => <span className="mn">{x.minutes}′</span> },
        num("goals", t("player.stat.goals", "Goals"), "⚽"),
        num("assists", t("player.stat.assists", "Assists"), "🅰️"),
        num("yellow", t("player.stat.yellow", "Yellow cards"), "🟨"),
        num("red", t("player.stat.red", "Red cards"), "🟥"),
        { id: "rating", label: t("player.col.rating", "Rating"), className: "c", sort: (x) => x.extras.rating, render: (x) => <span className="mn" style={{ fontWeight: 800, color: ratingColor(x.extras.rating) }}>{x.extras.rating.toFixed(1)}</span> },
      ]}
      selects={[{ key: "role", label: t("player.fm.allRoles", "All roles"), options: [["", t("player.fm.allRoles", "All roles")], ["starter", t("player.starter", "Starter")], ["sub", t("player.sub", "Sub")]], test: (x, v) => (v === "starter") === x.starter }]}
      moreSelects={[
        { key: "minMin", label: t("player.fm.minMinutes", "Minutes played"), options: [["", t("player.fm.anyMinutes", "Any minutes")], ["45", "45′+"], ["60", "60′+"], ["90", "90′"]], test: (x, v) => x.minutes >= Number(v) },
        {
          key: "contrib", label: t("player.fm.contrib", "Contribution"),
          options: [["", t("player.fm.any", "Any")], ["goal", t("player.fm.withGoal", "Scored")], ["assist", t("player.fm.withAssist", "Assisted")], ["either", t("player.fm.withEither", "Goal or assist")], ["card", t("player.fm.withCard", "Booked")]],
          test: (x, v) => (v === "goal" ? x.goals > 0 : v === "assist" ? x.assists > 0 : v === "either" ? x.goals + x.assists > 0 : x.yellow + x.red > 0),
        },
        { key: "minRating", label: t("player.fm.minRating", "Rating"), options: [["", t("player.fm.anyRating", "Any rating")], ["6", "6.0+"], ["7", "7.0+"], ["8", "8.0+"]], test: (x, v) => x.extras.rating >= Number(v) },
      ]}
      renderDetail={(x) => <MatchDetail x={x} name={name} club={club} pos={pos} clubPath={clubPath} />}
      videoTo={(x) => `${clubPath}/match/${x.m.id}`}
    />
  );
};
PlayerMatchesTab.propTypes = { played: playedShape.isRequired, name: PropTypes.string.isRequired, club: PropTypes.string.isRequired, pos: PropTypes.string, iso: PropTypes.string.isRequired, clubPath: PropTypes.string.isRequired };

const DETAIL_STATS = ["shots", "onTarget", "keyPasses", "dribbles", "duelsWon", "tackles", "interceptions", "passes"];

/**
 * Mapa de calor del jugador en un partido (generado: playerHeatmap.js), con el
 * sistema que usó su club ese día y el mismo puesto que en la cabecera.
 */
const MatchHeatmap = ({ x, name, club, pos }) => {
  const { t } = useTranslation();
  const lineup = x.m.lineups?.[x.home ? "h" : "a"]?.formation;
  const formation = /^d(-d)+$/.test(lineup ?? "") ? lineup : formationOf(club);
  const slot = pitchSlotOf(formation, pos, Math.floor(rngOf(`slot:${club}|${name}`)() * 1000));
  const points = matchHeatmapPoints({ formation, slot, pos, seed: `${club}|${name}|${x.m.id}`, minutes: x.minutes, shots: x.extras.shots });
  const label = t("player.hero.heatmap", "Heat map");
  return (
    <div className="ps-heat">
      <div className="ss-lbl" style={{ marginBottom: 6 }}>{label} · <span className="mn">{x.minutes}′</span></div>
      <HeatmapPitch points={points} width="100%" label={label} />
      <div className="ps-heat-dir" aria-hidden="true">{t("player.heatDir", "Attack")} →</div>
    </div>
  );
};
MatchHeatmap.propTypes = { x: PropTypes.object.isRequired, name: PropTypes.string.isRequired, club: PropTypes.string.isRequired, pos: PropTypes.string };

/** Detalle del jugador en un partido (panel del acordeón): rol, minutos, nota, estadísticas, incidencias y mapa de calor. */
const MatchDetail = ({ x, name, club, pos, clubPath }) => {
  const { t } = useTranslation();
  const events = playerEvents(name, [x]);
  const pct = x.extras.passes ? Math.round((x.extras.passesOk / x.extras.passes) * 100) : null;
  const tile = (label, value, color) => (
    <div key={label} style={{ background: "var(--card2)", border: "1px solid var(--border)", borderRadius: 6, padding: "8px 10px" }}>
      <div className="mn" style={{ fontSize: 16, fontWeight: 800, color }}>{value}</div>
      <div className="ss-lbl">{label}</div>
    </div>
  );
  return (
    <div className="ps-detail">
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(110px,1fr))", gap: 8 }}>
        {tile(t("player.col.role", "Role"), x.starter ? t("player.starter", "Starter") : t("player.sub", "Sub"))}
        {tile(t("player.stat.minutes", "Minutes"), `${x.minutes}′`)}
        {tile(t("player.col.rating", "Rating"), x.extras.rating.toFixed(1), ratingColor(x.extras.rating))}
        {tile(t("player.stat.goals", "Goals"), x.goals)}
        {tile(t("player.stat.assists", "Assists"), x.assists)}
        {DETAIL_STATS.map((k) => tile(t(`player.stat.${k}`), x.extras[k]))}
        {pct != null && tile(t("player.stat.passPct", "Pass accuracy (%)"), `${pct}%`)}
      </div>
      {events.length > 0 && (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 10 }}>
          {events.map((e, i) => (
            <span key={i} className="badge" style={{ fontSize: "var(--fs-sm)" }}>
              {EVENT_ICON[e.kind]} <span className="mn">{e.min}′</span> {t(`player.event.${e.kind}`)}{e.other ? ` · ${t(e.kind === "assist" ? "player.event.forScorer" : "player.event.fromAssist", { name: e.other })}` : ""}
            </span>
          ))}
        </div>
      )}
      <MatchHeatmap x={x} name={name} club={club} pos={pos} />
      <div style={{ marginTop: 10, textAlign: "right" }}>
        <Link to={`${clubPath}/match/${x.m.id}`} style={{ fontSize: 12, color: "var(--blue)" }}>{t("player.seasonRow.matchPage", "Match page")} →</Link>
      </div>
    </div>
  );
};
MatchDetail.propTypes = { x: PropTypes.object.isRequired, name: PropTypes.string.isRequired, club: PropTypes.string.isRequired, pos: PropTypes.string, clubPath: PropTypes.string.isRequired };

/**
 * Temporada: un partido por fila. Al pulsar la fila se despliega (acordeón, uno
 * abierto a la vez) el detalle del jugador en ese partido; el icono 🎬 de cada
 * fila abre el vídeo del partido en su ficha (`#video`).
 */
export const PlayerSeasonTab = ({ played, name, club, pos, iso, clubPath, season }) => {
  const { t, i18n } = useTranslation();
  const [open, setOpen] = useState(null);
  return (
    <Card>
      <CardHead title={t("player.season", "Season")} right={season ? <span className="mn" style={{ fontSize: "var(--fs-sm)" }}>{season}</span> : null} />
      <CardBody>
        {played.map((x) => {
          const isOpen = open === x.m.id;
          const panel = `ps-${x.m.id}`;
          return (
            <div key={x.m.id} className={`ps-row${isOpen ? " open" : ""}`}>
              <div className="ps-head">
                <button type="button" className="ps-toggle" aria-expanded={isOpen} aria-controls={panel} onClick={() => setOpen(isOpen ? null : x.m.id)}>
                  <span style={{ fontSize: "var(--fs-xs)", color: "var(--text3)" }}>{new Date(x.m.date).toLocaleDateString(i18n.language, { day: "numeric", month: "short" })}</span>
                  <Opponent x={x} iso={iso} />
                  <span>{x.goals > 0 ? "⚽".repeat(x.goals) : ""}{x.assists > 0 ? "🅰️".repeat(x.assists) : ""}</span>
                  <span className="mn" style={{ fontWeight: 800 }}>{x.m.home.score} – {x.m.away.score}</span>
                  <span className="ps-chev" aria-hidden="true">▾</span>
                </button>
                <VideoLink to={`${clubPath}/match/${x.m.id}`} />
              </div>
              {isOpen && <div id={panel}><MatchDetail x={x} name={name} club={club} pos={pos} clubPath={clubPath} /></div>}
            </div>
          );
        })}
        {played.length === 0 && <div className="dash-empty">{t("player.noApps", "No appearances this season.")}</div>}
      </CardBody>
    </Card>
  );
};
PlayerSeasonTab.propTypes = { played: playedShape.isRequired, name: PropTypes.string.isRequired, club: PropTypes.string.isRequired, pos: PropTypes.string, iso: PropTypes.string.isRequired, clubPath: PropTypes.string.isRequired, season: PropTypes.string };

const EVENT_ICON = { goal: "⚽", penalty: "⚽", assist: "🅰️", yellow: "🟨", red: "🟥", subIn: "🔼", subOut: "🔽" };

/** Cronología de goles, asistencias, tarjetas y cambios del jugador, por partido. */
export const PlayerEventsTab = ({ name, played, iso, clubPath }) => {
  const { t, i18n } = useTranslation();
  const withEvents = played.map((x) => ({ x, events: playerEvents(name, [x]) })).filter((e) => e.events.length);
  if (!withEvents.length) return <div className="dash-empty">{t("player.noEvents", "No events this season.")}</div>;
  return (
    <Card>
      <CardHead title={`⚡ ${t("player.tabs.events", "Events")}`} />
      <CardBody>
        {withEvents.map(({ x, events }) => (
          <div key={x.m.id} style={{ marginBottom: 14 }}>
            <Link to={`${clubPath}/match/${x.m.id}`} className="squad-pos-lbl" style={{ display: "flex", alignItems: "center", gap: 8, color: "var(--text2)" }}>
              <span>{new Date(x.m.date).toLocaleDateString(i18n.language, { day: "numeric", month: "short" })}</span>
              <Opponent x={x} iso={iso} />
              <span className="mn" style={{ marginLeft: "auto" }}>{x.m.home.score} – {x.m.away.score}</span>
            </Link>
            {events.map((e, i) => (
              <div key={i} style={{ display: "grid", gridTemplateColumns: "44px 24px 1fr", gap: 8, alignItems: "center", padding: "6px 0", borderBottom: "1px solid var(--border)", fontSize: 12 }}>
                <span className="mn" style={{ color: "var(--text3)" }}>{e.min}′</span>
                <span>{EVENT_ICON[e.kind]}</span>
                <span>
                  {t(`player.event.${e.kind}`)}
                  {e.other && <span className="dim"> · {e.kind === "assist" ? t("player.event.forScorer", { name: e.other, defaultValue: "for {{name}}" }) : t("player.event.fromAssist", { name: e.other, defaultValue: "assist: {{name}}" })}</span>}
                </span>
              </div>
            ))}
          </div>
        ))}
      </CardBody>
    </Card>
  );
};
PlayerEventsTab.propTypes = { name: PropTypes.string.isRequired, played: playedShape.isRequired, iso: PropTypes.string.isRequired, clubPath: PropTypes.string.isRequired };

/** Estadísticas de la temporada: total, por partido, por 90', en casa y fuera. */
export const PlayerStatsTab = ({ st }) => {
  const { t } = useTranslation();
  const sum = (rows, k) => rows.reduce((s, x) => s + (k in x ? x[k] : x.extras[k]), 0);
  const homeRows = st.played.filter((x) => x.home), awayRows = st.played.filter((x) => !x.home);
  const keys = ["minutes", "goals", "assists", ...EXTRA_STATS.filter((k) => k !== "passesOk"), "yellow", "red"];
  const fmt = (v) => (Number.isInteger(v) ? String(v) : v.toFixed(2));
  const avgRating = (rows) => (rows.length ? (rows.reduce((s, x) => s + x.extras.rating, 0) / rows.length).toFixed(2) : "—");
  const pct = (rows) => { const p = sum(rows, "passes"); return p ? `${Math.round((sum(rows, "passesOk") / p) * 100)}%` : "—"; };
  return (
    <Card>
      <CardHead title={`📈 ${t("player.tabs.stats", "Stats")}`} />
      <div style={{ overflowX: "auto" }}>
        <table>
          <thead>
            <tr>
              <th>{t("pages.countryClub.perf.stat", "Statistic")}</th>
              <th className="c">{t("player.col.total", "Total")}</th>
              <th className="c">{t("player.col.perMatch", "Per match")}</th>
              <th className="c">{t("player.col.per90", "Per 90'")}</th>
              <th className="c">{t("player.col.home", "Home")}</th>
              <th className="c">{t("player.col.away", "Away")}</th>
            </tr>
          </thead>
          <tbody>
            <tr><td style={{ fontWeight: 700 }}>{t("player.apps", "Appearances")}</td><td className="c mn">{st.apps}</td><td className="c mn">—</td><td className="c mn">—</td><td className="c mn">{homeRows.length}</td><td className="c mn">{awayRows.length}</td></tr>
            <tr><td style={{ fontWeight: 700 }}>{t("player.starts", "Starts")}</td><td className="c mn">{st.starts}</td><td className="c mn">—</td><td className="c mn">—</td><td className="c mn">{homeRows.filter((x) => x.starter).length}</td><td className="c mn">{awayRows.filter((x) => x.starter).length}</td></tr>
            {keys.map((k) => (
              <tr key={k}>
                <td style={{ fontWeight: 700 }}>{t(`player.stat.${k}`)}</td>
                <td className="c mn">{st[k]}</td>
                <td className="c mn">{st.apps ? fmt(st[k] / st.apps) : "—"}</td>
                <td className="c mn">{k === "minutes" || !st.minutes ? "—" : fmt((st[k] * 90) / st.minutes)}</td>
                <td className="c mn">{sum(homeRows, k)}</td>
                <td className="c mn">{sum(awayRows, k)}</td>
              </tr>
            ))}
            <tr><td style={{ fontWeight: 700 }}>{t("player.stat.passPct", "Pass accuracy")}</td><td className="c mn">{pct(st.played)}</td><td className="c mn">—</td><td className="c mn">—</td><td className="c mn">{pct(homeRows)}</td><td className="c mn">{pct(awayRows)}</td></tr>
            <tr><td style={{ fontWeight: 700 }}>{t("player.col.rating", "Rating")}</td><td className="c mn" style={{ fontWeight: 800 }}>{avgRating(st.played)}</td><td className="c mn">—</td><td className="c mn">—</td><td className="c mn">{avgRating(homeRows)}</td><td className="c mn">{avgRating(awayRows)}</td></tr>
          </tbody>
        </table>
      </div>
    </Card>
  );
};
PlayerStatsTab.propTypes = { st: PropTypes.object.isRequired };

const TYPE_VARIANT = { transfer: "gold", loan: "blue", free: "green", promotion: "dim" };

/** Historial de traspasos (data/playerSeason.js → playerTransfers). */
export const PlayerTransfersTab = ({ rows, iso, countrySlug, value }) => {
  const { t } = useTranslation();
  const clubCell = (name) => {
    const known = findClub(iso, clubSlug(name));
    return known
      ? <Link to={`/country/${countrySlug}/club/${clubSlug(known.name)}`} style={{ display: "inline-flex", alignItems: "center", gap: 6, color: "var(--text)" }}><ClubCrest iso={iso} name={known.name} size={16} />{name}</Link>
      : <span>{name}</span>;
  };
  return (
    <Card>
      <CardHead title={`🔁 ${t("player.tabs.transfers", "Transfers")}`} right={<span className="gold mn" style={{ fontSize: 12, fontWeight: 700 }}>{t("player.value", "Market value")}: {formatEuros(value)}</span>} />
      {rows.length ? (
        <div style={{ overflowX: "auto" }}>
          <table>
            <thead>
              <tr>
                <th>{t("player.col.season", "Season")}</th>
                <th>{t("player.col.from", "From")}</th>
                <th>{t("player.col.to", "To")}</th>
                <th className="c">{t("player.col.type", "Type")}</th>
                <th style={{ textAlign: "right" }}>{t("player.col.fee", "Fee")}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={`${r.year}-${r.to}-${i}`}>
                  <td className="mn">{r.year ?? "—"}</td>
                  <td>{clubCell(r.from)}</td>
                  <td>{clubCell(r.to)}</td>
                  <td className="c"><Badge variant={TYPE_VARIANT[r.type]}>{t(`player.transferType.${r.type}`)}</Badge></td>
                  <td className="mn gold" style={{ textAlign: "right", fontWeight: 700 }}>{r.fee ? formatEuros(r.fee) : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : <CardBody><div className="dash-empty">{t("player.noTransfers", "No transfers recorded.")}</div></CardBody>}
    </Card>
  );
};
PlayerTransfersTab.propTypes = { rows: PropTypes.array.isRequired, iso: PropTypes.string.isRequired, countrySlug: PropTypes.string.isRequired, value: PropTypes.number.isRequired };

/** Miniatura de vídeo: campo con el minuto y botón de reproducir. */
export const VideoThumb = ({ label, min }) => (
  <div style={{ position: "relative", borderRadius: 8, overflow: "hidden" }}>
    <PitchBase width="100%" label={label} />
    <span style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center" }}>
      <span style={{ width: 38, height: 38, borderRadius: "50%", background: "rgba(5,12,26,.75)", color: "#fff", display: "inline-flex", alignItems: "center", justifyContent: "center", fontSize: 16 }}>▶</span>
    </span>
    <span className="mn" style={{ position: "absolute", right: 6, bottom: 6, background: "rgba(5,12,26,.8)", color: "#fff", fontSize: "var(--fs-xs)", padding: "1px 5px", borderRadius: 3 }}>{min}′</span>
  </div>
);
VideoThumb.propTypes = { label: PropTypes.string.isRequired, min: PropTypes.number.isRequired };

/**
 * Multimedia: fotos (la foto libre del jugador, con su autor) y vídeos de sus
 * jugadas de la temporada (goles y asistencias), que abren el partido.
 */
export const PlayerMediaTab = ({ name, played, photo, credit, shirt, clubPath }) => {
  const { t } = useTranslation();
  const clips = played.flatMap((x) => playerEvents(name, [x]).filter((e) => ["goal", "penalty", "assist"].includes(e.kind)).map((e) => ({ ...e, x })));
  return (
    <div style={{ display: "grid", gap: 14 }}>
      <Card>
        <CardHead title={`🎬 ${t("player.media.videos", "Videos")}`} right={<Badge variant="green">{clips.length}</Badge>} />
        <CardBody>
          {clips.length ? (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(210px,1fr))", gap: 14 }}>
              {clips.map((c, i) => {
                const them = c.x.home ? c.x.m.away : c.x.m.home;
                const title = `${t(`player.event.${c.kind}`)} · ${t("player.media.vs", { team: them.team, defaultValue: "vs {{team}}" })}`;
                return (
                  <Link key={`${c.x.m.id}-${i}`} to={`${clubPath}/match/${c.x.m.id}`} style={{ color: "var(--text)", display: "grid", gap: 6 }}>
                    <VideoThumb label={title} min={c.min} />
                    <span style={{ fontSize: 12, fontWeight: 700 }}>{title}</span>
                    <span className="mn" style={{ fontSize: "var(--fs-xs)", color: "var(--text3)" }}>{c.x.m.home.team} {c.x.m.home.score} – {c.x.m.away.score} {c.x.m.away.team}</span>
                  </Link>
                );
              })}
            </div>
          ) : <div className="dash-empty">{t("player.media.noVideos", "No highlights this season.")}</div>}
        </CardBody>
      </Card>
      <Card>
        <CardHead title={`📷 ${t("player.media.photos", "Photos")}`} />
        <CardBody>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(160px,1fr))", gap: 12 }}>
            <figure style={{ margin: 0 }}>
              <div className="pt-photo" style={{ aspectRatio: "3/4", borderRadius: 8, overflow: "hidden", background: "var(--tile)", border: "1px solid var(--tile-border)" }}>
                {photo ? <img src={photo} alt={name} style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: "top" }} /> : <Silhouette shirt={shirt} />}
              </div>
              {credit && <figcaption style={{ fontSize: "var(--fs-xs)", color: "var(--text3)", marginTop: 4 }}>{t("player.photoBy", "Photo")}: {credit}</figcaption>}
            </figure>
          </div>
        </CardBody>
      </Card>
    </div>
  );
};
PlayerMediaTab.propTypes = { name: PropTypes.string.isRequired, played: playedShape.isRequired, photo: PropTypes.string, credit: PropTypes.string, shirt: PropTypes.string, clubPath: PropTypes.string.isRequired };

/**
 * Highlights: vídeos del jugador por tipo de acción, ordenados por sus
 * cualidades (data/playerHighlights.js). Arriba, el informe automático y las
 * mejores acciones; después, una tarjeta por categoría con su icono de vídeo,
 * título y número de clips. Al elegir una, se muestran sus vídeos; cada uno
 * abre el vídeo de su partido.
 */
export const PlayerHighlightsTab = ({ name, club, pos, played, perf, clubPath }) => {
  const { t, i18n } = useTranslation();
  const [sel, setSel] = useState("report");
  const hl = playerHighlights({ name, club, pos, played, perf });
  const all = [hl.report, hl.best, ...hl.categories];
  if (!hl.report.clips.length) return <div className="dash-empty">{t("player.media.noVideos", "No highlights this season.")}</div>;
  const current = all.find((c) => c.key === sel) ?? hl.report;
  const title = (c) => t(`player.hl.${c.key}`);
  const meta = (c) => `${t("player.hl.clips", { count: c.clips.length, defaultValue: "{{count}} videos" })} · ${clipsDuration(c.clips)}`;
  const tile = (c) => (
    <button key={c.key} type="button" className={`hl-tile${c.key === current.key ? " on" : ""}`} aria-pressed={c.key === current.key} onClick={() => setSel(c.key)}>
      <span className="hl-play" aria-hidden="true">▶</span>
      <span style={{ minWidth: 0 }}>
        <span className="hl-title">{c.icon} {title(c)}</span>
        <span className="hl-meta">{meta(c)}</span>
      </span>
      {c.strength && <span className="hl-strength">{t("player.hl.strength", "Strength")}</span>}
    </button>
  );
  return (
    <div style={{ display: "grid", gap: 14 }}>
      <Card>
        <CardHead title={`🎬 ${t("player.tabs.highlights", "Highlights")}`} />
        <CardBody>
          <div className="hl-grid hl-main">{tile(hl.report)}{tile(hl.best)}</div>
          <div className="hl-grid" style={{ marginTop: 10 }}>{hl.categories.map(tile)}</div>
        </CardBody>
      </Card>
      <Card>
        <CardHead title={`${current.icon} ${title(current)}`} right={<span className="mn" style={{ fontSize: "var(--fs-sm)", color: "var(--text2)" }}>{meta(current)}</span>} />
        <CardBody>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(200px,1fr))", gap: 14 }}>
            {current.clips.map((c, i) => {
              const them = c.x.home ? c.x.m.away : c.x.m.home;
              const label = `${t(`player.hl.${c.cat ?? current.key}`)} · ${t("player.media.vs", { team: them.team, defaultValue: "vs {{team}}" })}`;
              return (
                <Link key={`${c.x.m.id}-${c.min}-${i}`} to={`${clubPath}/match/${c.x.m.id}#video`} style={{ color: "var(--text)", display: "grid", gap: 6 }}>
                  <VideoThumb label={label} min={c.min} />
                  <span style={{ fontSize: 12, fontWeight: 700 }}>🎬 {label}</span>
                  <span className="mn" style={{ fontSize: "var(--fs-xs)", color: "var(--text3)" }}>
                    {new Date(c.x.m.date).toLocaleDateString(i18n.language, { day: "numeric", month: "short" })} · {c.x.m.home.team} {c.x.m.home.score} – {c.x.m.away.score} {c.x.m.away.team} · 0:{String(c.dur).padStart(2, "0")}
                  </span>
                </Link>
              );
            })}
          </div>
        </CardBody>
      </Card>
    </div>
  );
};
PlayerHighlightsTab.propTypes = { name: PropTypes.string.isRequired, club: PropTypes.string.isRequired, pos: PropTypes.string, played: playedShape.isRequired, perf: PropTypes.object, clubPath: PropTypes.string.isRequired };
