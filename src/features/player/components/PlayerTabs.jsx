import PropTypes from "prop-types";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Card, CardHead, CardBody } from "../../../components/atoms/Card";
import Badge from "../../../components/atoms/Badge";
import ClubCrest from "../../country/components/ClubCrest";
import { Silhouette } from "../../country/components/PlayerTile";
import { PitchBase } from "../../country/components/ClubHeader";
import { findClub, clubSlug } from "../../country/data/countryLeagues";
import { formatEuros } from "../../country/data/clubProfile";
import { EXTRA_STATS } from "../data/playerProfile";
import { playerEvents } from "../data/playerSeason";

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

/** Todos los partidos del jugador en la temporada, con sus números y nota. */
export const PlayerMatchesTab = ({ played, iso, clubPath }) => {
  const { t, i18n } = useTranslation();
  if (!played.length) return <div className="dash-empty">{t("player.noApps", "No appearances this season.")}</div>;
  return (
    <Card>
      <CardHead title={`🗓 ${t("player.tabs.matches", "Full matches")}`} right={<Badge variant="green">{played.length}</Badge>} />
      <div style={{ overflowX: "auto" }}>
        <table>
          <thead>
            <tr>
              <th>{t("player.col.date", "Date")}</th>
              <th>{t("player.col.opponent", "Opponent")}</th>
              <th className="c">{t("player.col.result", "Result")}</th>
              <th className="c">{t("player.col.role", "Role")}</th>
              <th className="c">{t("player.col.min", "Min")}</th>
              <th className="c">⚽</th>
              <th className="c">🅰️</th>
              <th className="c">🟨</th>
              <th className="c">🟥</th>
              <th className="c">{t("player.col.rating", "Rating")}</th>
            </tr>
          </thead>
          <tbody>
            {played.map((x) => (
              <tr key={x.m.id}>
                <td className="mn" style={{ fontSize: "var(--fs-sm)" }}>{new Date(x.m.date).toLocaleDateString(i18n.language, { day: "numeric", month: "short", year: "2-digit" })}</td>
                <td><Opponent x={x} iso={iso} /></td>
                <td className="c">
                  <Link to={`${clubPath}/match/${x.m.id}`} style={{ display: "inline-flex", alignItems: "center", gap: 6, color: "var(--text)" }}>
                    <span className={`fp ${RES[x.result]}`}>{t(`pages.countryClub.res.${x.result}`, x.result)}</span>
                    <span className="mn" style={{ fontWeight: 800 }}>{x.m.home.score} – {x.m.away.score}</span>
                  </Link>
                </td>
                <td className="c" style={{ fontSize: "var(--fs-sm)" }}>{x.starter ? t("player.starter", "Starter") : t("player.sub", "Sub")}</td>
                <td className="c mn">{x.minutes}′</td>
                <td className="c mn">{x.goals || "—"}</td>
                <td className="c mn">{x.assists || "—"}</td>
                <td className="c mn">{x.yellow || "—"}</td>
                <td className="c mn">{x.red || "—"}</td>
                <td className="c mn" style={{ fontWeight: 800, color: ratingColor(x.extras.rating) }}>{x.extras.rating.toFixed(1)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
};
PlayerMatchesTab.propTypes = { played: playedShape.isRequired, iso: PropTypes.string.isRequired, clubPath: PropTypes.string.isRequired };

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
