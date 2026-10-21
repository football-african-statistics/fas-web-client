import { clubCrestSrc } from "../data/clubBadge";
import PropTypes from "prop-types";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Card, CardHead, CardBody } from "../../../components/atoms/Card";
import Badge from "../../../components/atoms/Badge";
import YouTubeGallery from "../../media/components/YouTubeGallery";
import { clubVideos } from "../../media/data/youtubeVideos";
import StatBox from "../../../components/atoms/StatBox";
import CrestTile, { CrestGrid } from "../../../components/molecules/CrestTile";
import ClubCrest from "./ClubCrest";
import { VideoThumb } from "../../player/components/PlayerTabs";
import { clubSlug } from "../data/countryLeagues";
import { formatEuros } from "../data/clubProfile";
import { playerPath } from "../../player/data/playerProfile";
import { playerPhotoUrl, playerPhotoCredit } from "../../player/data/playerPhotos";

/** Estadísticas del equipo: total, por partido, en casa y fuera (data/clubPerformance.js → clubStatsTable). */
export const ClubStatsTab = ({ rows, played }) => {
  const { t } = useTranslation();
  const label = (k) => t(`pages.countryClub.perf.m.${k}`, { defaultValue: t(`pages.countryClub.stat.${k}`) });
  const fmt = (r, v) => (r.avg ? `${v}%` : v);
  return (
    <Card>
      <CardHead title={`📈 ${t("pages.countryClub.tabs.stats", "Stats")}`} right={<Badge variant="green">{t("pages.countryClub.hero.played", "Matches played")}: {played}</Badge>} />
      <div style={{ overflowX: "auto" }}>
        <table>
          <thead>
            <tr>
              <th>{t("pages.countryClub.perf.stat", "Statistic")}</th>
              <th className="c">{t("player.col.total", "Total")}</th>
              <th className="c">{t("player.col.perMatch", "Per match")}</th>
              <th className="c">{t("player.col.home", "Home")}</th>
              <th className="c">{t("player.col.away", "Away")}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.key}>
                <td style={{ fontWeight: 700 }}>{label(r.key)}</td>
                <td className="c mn" style={{ fontWeight: 800 }}>{fmt(r, r.total)}</td>
                <td className="c mn">{r.avg ? "—" : r.perMatch.toFixed(1)}</td>
                <td className="c mn">{fmt(r, r.home)}</td>
                <td className="c mn">{fmt(r, r.away)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
};
ClubStatsTab.propTypes = { rows: PropTypes.array.isRequired, played: PropTypes.number.isRequired };

const TYPE_VARIANT = { transfer: "gold", loan: "blue", free: "green", promotion: "dim" };

/** Tabla de llegadas o salidas del club. */
const TransferTable = ({ title, rows, iso, countrySlug, dir }) => {
  const { t } = useTranslation();
  return (
    <Card style={{ marginBottom: 14 }}>
      <CardHead title={title} right={<Badge variant={dir === "in" ? "green" : "red"}>{rows.length}</Badge>} />
      {rows.length ? (
        <div style={{ overflowX: "auto" }}>
          <table>
            <thead>
              <tr>
                <th>{t("player.col.season", "Season")}</th>
                <th>{t("pages.countryClub.player", "Player")}</th>
                <th>{dir === "in" ? t("player.col.from", "From") : t("player.col.to", "To")}</th>
                <th className="c">{t("player.col.type", "Type")}</th>
                <th style={{ textAlign: "right" }}>{t("player.col.fee", "Fee")}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => {
                const other = dir === "in" ? r.from : r.club;
                return (
                  <tr key={`${r.player.name}-${r.year}-${i}`}>
                    <td className="mn">{r.year ?? "—"}</td>
                    <td style={{ fontWeight: 700 }}><Link to={playerPath(countrySlug, r.club, r.player.name)} style={{ color: "var(--text)" }}>{r.player.name}</Link> <span className="dim mn" style={{ fontSize: "var(--fs-xs)" }}>{r.player.pos}</span></td>
                    <td><span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}><ClubCrest iso={iso} name={String(other).trim()} size={16} />{other}</span></td>
                    <td className="c"><Badge variant={TYPE_VARIANT[r.type]}>{t(`player.transferType.${r.type}`)}</Badge></td>
                    <td className="mn gold" style={{ textAlign: "right", fontWeight: 700 }}>{r.fee ? formatEuros(r.fee) : "—"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : <CardBody><div className="dash-empty">{t("player.noTransfers", "No transfers recorded.")}</div></CardBody>}
    </Card>
  );
};
TransferTable.propTypes = { title: PropTypes.string.isRequired, rows: PropTypes.array.isRequired, iso: PropTypes.string.isRequired, countrySlug: PropTypes.string.isRequired, dir: PropTypes.oneOf(["in", "out"]).isRequired };

/** Llegadas y salidas del club, con su balance de importes. */
export const ClubTransfersTab = ({ transfers, iso, countrySlug }) => {
  const { t } = useTranslation();
  const spent = transfers.arrivals.reduce((s, r) => s + r.fee, 0);
  const earned = transfers.departures.reduce((s, r) => s + r.fee, 0);
  return (
    <>
      <div className="stat-grid sg4" style={{ marginBottom: 14 }}>
        <StatBox value={transfers.arrivals.length} label={t("pages.countryClub.transfers.arrivals", "Arrivals")} variant="green" />
        <StatBox value={transfers.departures.length} label={t("pages.countryClub.transfers.departures", "Departures")} variant="red" />
        <StatBox value={formatEuros(spent)} label={t("pages.countryClub.transfers.spent", "Spent")} variant="gold" />
        <StatBox value={formatEuros(earned)} label={t("pages.countryClub.transfers.earned", "Earned")} variant="white" />
      </div>
      <TransferTable title={`⬇️ ${t("pages.countryClub.transfers.arrivals", "Arrivals")}`} rows={transfers.arrivals} iso={iso} countrySlug={countrySlug} dir="in" />
      <TransferTable title={`⬆️ ${t("pages.countryClub.transfers.departures", "Departures")}`} rows={transfers.departures} iso={iso} countrySlug={countrySlug} dir="out" />
    </>
  );
};
ClubTransfersTab.propTypes = { transfers: PropTypes.shape({ arrivals: PropTypes.array, departures: PropTypes.array }).isRequired, iso: PropTypes.string.isRequired, countrySlug: PropTypes.string.isRequired };

/** Su fila de la clasificación (si la hay) y el resto de clubes de la liga en mosaico. */
export const ClubLeagueTab = ({ club, iso, countrySlug, row, table }) => {
  const { t } = useTranslation();
  const others = club.league.teams.filter(([name]) => name !== club.name);
  const leaguePath = `/country/${countrySlug}/league/${club.league.id}`;
  return (
    <>
      <Card style={{ marginBottom: 14 }}>
        <CardHead title={`🏆 ${club.league.name}`} right={<Link to={`${leaguePath}?tab=standings`} style={{ fontSize: "var(--fs-sm)", color: "var(--blue)", fontWeight: 700 }}>{t("browse.viewStandings", "View standings")} →</Link>} />
        <CardBody>
          {row ? (
            <div className="stat-grid sg4">
              <StatBox value={<>{row.pos}°</>} label={t("pages.countryClub.leagueTab.position", { count: table?.rows.length ?? 0, defaultValue: "Position (of {{count}})" })} variant="green" />
              <StatBox value={row.pts} label={t("standings.col.pts", "Pts")} variant="gold" />
              <StatBox value={<>{row.w}-{row.d}-{row.l}</>} label={t("pages.countryClub.leagueTab.record", "W-D-L")} variant="white" />
              <StatBox value={<>{row.gf}:{row.ga}</>} label={t("pages.countryClub.hero.goals", "Goals")} variant="white" />
            </div>
          ) : <div className="dash-empty">{t("standings.pending", "Pending: no public source publishes this league's table yet.")}</div>}
          {row?.note && <div style={{ marginTop: 10, fontSize: "var(--fs-sm)", color: "var(--text3)" }}>{row.note}</div>}
        </CardBody>
      </Card>
      <Card>
        <CardHead title={t("pages.countryClub.otherClubs", { league: club.league.name, defaultValue: "Other clubs in {{league}}" })} right={<Badge variant="green">{others.length}</Badge>} />
        <CardBody>
          <CrestGrid>
            {others.map(([name, city]) => (
              <CrestTile key={name} to={`/country/${countrySlug}/club/${clubSlug(name)}`} src={clubCrestSrc(iso, name)} name={name} caption={city ?? null} />
            ))}
          </CrestGrid>
        </CardBody>
      </Card>
    </>
  );
};
ClubLeagueTab.propTypes = { club: PropTypes.object.isRequired, iso: PropTypes.string.isRequired, countrySlug: PropTypes.string.isRequired, row: PropTypes.object, table: PropTypes.object };

/**
 * Multimedia del club: jugadas de gol de la temporada (abren el partido) y
 * fotos de sus jugadores (libres, con autor).
 */
export const ClubMediaTab = ({ goals, squad, iso, club, countrySlug, clubPath }) => {
  const { t } = useTranslation();
  const photos = squad.map((p) => ({ p, src: playerPhotoUrl(iso, club, p.name), credit: playerPhotoCredit(iso, club, p.name) })).filter((x) => x.src);
  const official = clubVideos(iso, club);
  return (
    <div style={{ display: "grid", gap: 14 }}>
      {official.length > 0 && (
        <Card>
          <CardHead title={`📺 ${t("media.officialChannel", "Official channel")}`} right={<Badge variant="green">{official.length}</Badge>} />
          <CardBody><YouTubeGallery videos={official} /></CardBody>
        </Card>
      )}
      <Card>
        <CardHead title={`🎬 ${t("player.media.videos", "Videos")}`} right={<Badge variant="green">{goals.length}</Badge>} />
        <CardBody>
          {goals.length ? (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(210px,1fr))", gap: 14 }}>
              {goals.map(({ m, g, them }, i) => {
                const title = `${t("player.event.goal", "Goal")}${g.player ? ` · ${g.player}` : ""}`;
                return (
                  <Link key={`${m.id}-${i}`} to={`${clubPath}/match/${m.id}`} style={{ color: "var(--text)", display: "grid", gap: 6 }}>
                    <VideoThumb label={title} min={parseInt(g.min, 10)} />
                    <span style={{ fontSize: 12, fontWeight: 700 }}>{title}</span>
                    <span className="mn" style={{ fontSize: "var(--fs-xs)", color: "var(--text3)" }}>{t("player.media.vs", { team: them, defaultValue: "vs {{team}}" })} · {m.home.score} – {m.away.score}</span>
                  </Link>
                );
              })}
            </div>
          ) : <div className="dash-empty">{t("player.media.noVideos", "No highlights this season.")}</div>}
        </CardBody>
      </Card>
      <Card>
        <CardHead title={`📷 ${t("player.media.photos", "Photos")}`} right={<Badge variant="green">{photos.length}</Badge>} />
        <CardBody>
          {photos.length ? (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(150px,1fr))", gap: 12 }}>
              {photos.map(({ p, src, credit }) => (
                <Link key={p.name} to={playerPath(countrySlug, club, p.name)} style={{ color: "var(--text)" }}>
                  <figure style={{ margin: 0 }}>
                    <div style={{ aspectRatio: "3/4", borderRadius: 8, overflow: "hidden", border: "1px solid var(--tile-border)" }}>
                      <img src={src} alt={p.name} title={credit ? `${t("player.photoBy", "Photo")}: ${credit}` : undefined} style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: "top" }} />
                    </div>
                    <figcaption style={{ fontSize: 12, fontWeight: 700, marginTop: 4 }}>{p.name}</figcaption>
                  </figure>
                </Link>
              ))}
            </div>
          ) : <div className="dash-empty">{t("pages.countryClub.noPhotos", "No photos yet.")}</div>}
        </CardBody>
      </Card>
    </div>
  );
};
ClubMediaTab.propTypes = { goals: PropTypes.array.isRequired, squad: PropTypes.array.isRequired, iso: PropTypes.string.isRequired, club: PropTypes.string.isRequired, countrySlug: PropTypes.string.isRequired, clubPath: PropTypes.string.isRequired };
