import { formatDayMonthYear } from "../../../lib/dateTime";
import { useEffect, useRef } from "react";
import { apiMatchById } from "../../apiData/data/apiRegistry";
import { useMatchLineups, useTeamMatchStatistics } from "../../matches/hooks/useMatches";
import { toLineups, toStats } from "../../apiData/data/convert";
import { useApiCountry } from "../../apiData/hooks/useApiCountry";
import PropTypes from "prop-types";
import { Link, useLocation, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Card, CardHead, CardBody } from "../../../components/atoms/Card";
import { useAfricaCountries } from "../../map/hooks/useAfricaCountries";
import { findClub, clubSlug } from "../data/countryLeagues";
import { completeMatch } from "../data/clubMatches";
import { identityOf } from "../data/clubProfile";
import { useCountrySquads, toPlayer } from "../hooks/useCountrySquads";
import { useClubMatches } from "../hooks/useClubMatches";
import ClubCrest from "../components/ClubCrest";
import { YouTubePlayer } from "../../media/components/YouTubeGallery";
import { videoForMatch, VIDEO_CHANNELS } from "../../media/data/youtubeVideos";
import StatusMessage from "../../../components/molecules/StatusMessage";
import { usePageCrumb } from "../../../components/organisms/breadcrumbs";
import Icon, { IconText } from "../../../components/atoms/Icon";

const STATS = ["possession", "shots", "onTarget", "headShots", "keyPasses", "crosses", "dribbles", "duelsWon", "lostPossessions", "corners", "fouls", "yellow", "red", "offsides", "saves", "passes", "passPct"];
const STAT_LABELS = {
  possession: "Possession", shots: "Shots", onTarget: "Shots on target", corners: "Corners", fouls: "Fouls",
  yellow: "Yellow cards", red: "Red cards", offsides: "Offsides", saves: "Saves", passes: "Passes", passPct: "Pass accuracy",
  headShots: "Headers", keyPasses: "Key passes", crosses: "Crosses", dribbles: "Dribbles", duelsWon: "Duels won", lostPossessions: "Lost possessions",
};

const TeamHead = ({ side, iso, countrySlug }) => (
  <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8, minWidth: 0, textAlign: "center" }}>
    <ClubCrest iso={iso} name={side.club ?? side.team} size={64} />
    {side.club
      ? <Link to={`/country/${countrySlug}/club/${clubSlug(side.club)}`} style={{ color: "var(--text)", fontWeight: 800, fontSize: 15 }}>{side.team}</Link>
      : <span style={{ fontWeight: 800, fontSize: 15 }}>{side.team}</span>}
  </div>
);
TeamHead.propTypes = { side: PropTypes.object.isRequired, iso: PropTypes.string.isRequired, countrySlug: PropTypes.string.isRequired };

/** Barra comparativa de una estadística (local a la izquierda). */
const StatBar = ({ label, h, a, pct }) => {
  const total = h + a || 1;
  const fmt = (v) => (pct ? `${Math.round(v)}%` : v);
  return (
    <div style={{ marginBottom: 10 }}>
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, marginBottom: 4 }}>
        <span className="mn" style={{ fontWeight: h > a ? 800 : 500 }}>{fmt(h)}</span>
        <span style={{ color: "var(--text2)", fontSize: "var(--fs-sm)" }}>{label}</span>
        <span className="mn" style={{ fontWeight: a > h ? 800 : 500 }}>{fmt(a)}</span>
      </div>
      <div style={{ display: "flex", gap: 3, height: 6 }}>
        <div style={{ flex: 1, display: "flex", justifyContent: "flex-end", background: "var(--bg3)", borderRadius: 3, overflow: "hidden" }}>
          <div style={{ width: `${(h / total) * 100}%`, background: h >= a ? "var(--green)" : "var(--text3)" }} />
        </div>
        <div style={{ flex: 1, background: "var(--bg3)", borderRadius: 3, overflow: "hidden" }}>
          <div style={{ width: `${(a / total) * 100}%`, height: "100%", background: a >= h ? "var(--blue)" : "var(--text3)" }} />
        </div>
      </div>
    </div>
  );
};
StatBar.propTypes = { label: PropTypes.string.isRequired, h: PropTypes.number.isRequired, a: PropTypes.number.isRequired, pct: PropTypes.bool };

/** Alineación: once inicial y suplentes que entraron. */
const Lineup = ({ team, lineup }) => {
  const { t } = useTranslation();
  const starters = lineup.players.filter((p) => p[3]);
  const subs = lineup.players.filter((p) => !p[3] && p[4]);
  const row = ([no, name, pos, , subIn, subOut]) => (
    <div key={`${no}-${name}`} className="player-row" style={{ cursor: "default" }}>
      <span className="pr-num">{no ?? "—"}</span>
      <div className="pr-name">{name}{subOut ? <span style={{ color: "var(--red)", fontSize: "var(--fs-xs)" }}> ▼</span> : null}{subIn ? <span style={{ color: "var(--green)", fontSize: "var(--fs-xs)" }}> ▲</span> : null}</div>
      <span className="pr-pos">{pos ?? "—"}</span>
    </div>
  );
  return (
    <div>
      <div className="squad-pos-lbl">{team}{lineup.formation ? ` · ${lineup.formation}` : ""}</div>
      {starters.map(row)}
      {subs.length > 0 && <div className="squad-pos-lbl" style={{ marginTop: 8 }}>{t("match.subs", "Substitutes used")}</div>}
      {subs.map(row)}
    </div>
  );
};
Lineup.propTypes = { team: PropTypes.string.isRequired, lineup: PropTypes.shape({ formation: PropTypes.string, players: PropTypes.array.isRequired }).isRequired };

/**
 * Vídeo del partido (`#video`, adonde lleva el icono 🎬 de la temporada del
 * jugador). Aún no hay vídeos de partidos: se muestra el reproductor con el
 * aviso; cuando la API los tenga, basta con pasar `src`.
 */
/** Vídeo del partido: el resumen real del canal oficial (videoForMatch) o, si no lo hay, el aviso. */
const MatchVideo = ({ m, video }) => {
  const { t } = useTranslation();
  const { hash } = useLocation();
  const ref = useRef(null);
  useEffect(() => { if (hash === "#video") ref.current?.scrollIntoView?.({ behavior: "smooth", block: "start" }); }, [hash]);
  return (
    <div id="video" ref={ref} style={{ scrollMarginTop: 120 }}>
      <Card style={{ marginTop: 14 }}>
        <CardHead title={`🎬 ${t("match.video", "Match video")}`} />
        <CardBody>
          {video
            ? (
              <div style={{ maxWidth: 860, margin: "0 auto" }}>
                <YouTubePlayer video={video} />
                <div style={{ marginTop: 8, fontSize: "var(--fs-sm)", color: "var(--text3)" }}>{video.title} · {VIDEO_CHANNELS[video.channel]?.name}</div>
              </div>
            )
            : (
              <div style={{ position: "relative", aspectRatio: "16/9", maxHeight: 360, margin: "0 auto", borderRadius: 8, background: "linear-gradient(135deg,#0b2a17,#123d22)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 10, color: "#fff", textAlign: "center", padding: 16 }}>
                <span style={{ width: 54, height: 54, borderRadius: "50%", background: "rgba(5,12,26,.75)", display: "inline-flex", alignItems: "center", justifyContent: "center", fontSize: 22 }}>▶</span>
                <span style={{ fontWeight: 800 }}>{m.home.team} {m.home.score} – {m.away.score} {m.away.team}</span>
                <span style={{ fontSize: "var(--fs-sm)" }}>{t("match.videoPending", "The video of this match is not available yet.")}</span>
              </div>
            )}
        </CardBody>
      </Card>
    </div>
  );
};
MatchVideo.propTypes = { m: PropTypes.object.isRequired, video: PropTypes.object };

/**
 * Resumen de un partido de un club (`/country/:slug/club/:club/match/:matchId`):
 * marcador, cronología (goles y tarjetas), estadísticas y alineaciones. Lo que
 * la fuente no publica se completa con data/clubMatches.js (completeMatch).
 */
const CountryMatchPage = () => {
  const { slug, club: clubParam, matchId } = useParams();
  const { t, i18n } = useTranslation();
  const { bySlug } = useAfricaCountries();
  const country = bySlug[slug] ?? null;
  const iso = country?.iso ?? null;
  const apiCountry = useApiCountry(iso);
  const club = iso ? findClub(iso, clubParam) : null;
  const { matches, season, isLoading, isError, retry } = useClubMatches(iso, club);
  const squads = useCountrySquads(club ? iso : null).data;

  // Partido de la API de otra competición del club (p. ej. la copa): se busca en todas.
  const apiFound = apiCountry.data ? apiMatchById(matchId) : null;
  const raw = matches.find((m) => m.id === matchId) ?? apiFound?.match;
  const matchLeague = apiFound?.league ?? club?.league;
  // Partido de la API: alineaciones y estadísticas reales (si las tiene).
  const apiLineups = useMatchLineups(raw?.apiId);
  const apiStats = useTeamMatchStatistics(raw?.apiId);
  usePageCrumb(raw ? `${raw.home.team} – ${raw.away.team}` : null);
  if (!club && apiCountry.isLoading) return <div className="wrap"><StatusMessage kind="loading" /></div>;
  if (club && isError) return <div className="wrap"><StatusMessage kind="error" onRetry={retry} /></div>;
  if (!club || (!isLoading && !raw)) return <div className="wrap"><StatusMessage kind="notFound" title={t("match.notFound", "Match not found.")} /></div>;
  if (!raw) return <div className="wrap"><StatusMessage kind="loading" /></div>;

  const squadOf = (side) => (squads?.[side.club ?? side.team]?.squad ?? []).map(toPlayer);
  const playerOf = (id) => apiCountry.data?.ids.player[id] ?? null;
  const realLineups = raw.apiId ? toLineups(raw, apiLineups.data, playerOf) : null;
  const realStats = raw.apiId ? toStats(raw, apiStats.data) : null;
  const completed = completeMatch(realLineups ? { ...raw, lineups: realLineups } : raw, { h: squadOf(raw.home), a: squadOf(raw.away) });
  // Las estadísticas que la API no tiene (pases, paradas…) siguen generadas.
  const m = realStats ? { ...completed, stats: { ...completed.stats, ...realStats } } : completed;
  const date = new Date(m.date);
  const venue = m.venue ?? identityOf(iso, m.home.club ?? m.home.team).stadium ?? null;
  const timeline = [
    ...(m.goals ?? []).map((g) => ({ ...g, kind: "goal" })),
    ...(m.cards ?? []).map((c) => ({ ...c, kind: c.red ? "red" : "yellow" })),
  ].sort((x, y) => parseInt(x.min, 10) - parseInt(y.min, 10));
  const icon = { goal: "⚽", yellow: "🟨", red: "🟥" };

  return (
    <div>
      <div className="club-hero">
        <div className="wrap" style={{ paddingTop: 20, paddingBottom: 20 }}>
          <div style={{ textAlign: "center", fontSize: "var(--fs-sm)", color: "var(--text3)", marginBottom: 14 }}>
            <Link to={`/country/${slug}/league/${matchLeague.id}`} style={{ color: "var(--green)", fontWeight: 700 }}>{matchLeague.name}</Link>
            {(apiFound ? matchLeague.season : season) && <> · {t("pages.country.seasonLabel", { season: apiFound ? matchLeague.season : season, defaultValue: "Season {{season}}" })}</>}
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr auto 1fr", alignItems: "center", gap: 16, maxWidth: 720, margin: "0 auto" }}>
            <TeamHead side={m.home} iso={iso} countrySlug={slug} />
            <div style={{ textAlign: "center" }}>
              <div style={{ fontFamily: "var(--head)", fontSize: 44, fontWeight: 900, letterSpacing: 2 }}>{m.home.score} – {m.away.score}</div>
              <div style={{ fontSize: "var(--fs-sm)", color: "var(--text3)" }}>{t("match.fullTime", "Full time")}</div>
            </div>
            <TeamHead side={m.away} iso={iso} countrySlug={slug} />
          </div>
          <div style={{ textAlign: "center", fontSize: 12, color: "var(--text2)", marginTop: 14 }}>
            {formatDayMonthYear(m.date)}
            {" · "}{date.toLocaleTimeString(i18n.language, { hour: "2-digit", minute: "2-digit" })}
            {venue && <> · <Icon name="🏟" size={12} /> {[venue, m.city].filter(Boolean).join(", ")}</>}
            {m.attendance ? <> · {t("match.attendance", { count: m.attendance.toLocaleString(i18n.language), defaultValue: "{{count}} spectators" })}</> : null}
          </div>
        </div>
      </div>

      <div className="wrap">
        <div className="grid-2">
          <div>
            <Card style={{ marginBottom: 14 }}>
              <CardHead title={t("match.timeline", "Match events")} />
              <CardBody>
                {timeline.length === 0 && <div className="dash-empty">{t("match.noEvents", "No goals or cards.")}</div>}
                {timeline.map((e, i) => (
                  <div key={i} style={{ display: "grid", gridTemplateColumns: "1fr 44px 1fr", alignItems: "center", gap: 8, padding: "6px 0", borderBottom: "1px solid var(--border)", fontSize: 12 }}>
                    <div style={{ textAlign: "right" }}>{e.side === "h" && <>{e.player ?? "—"}{e.pen ? ` (${t("leagueActivity.pen", "pen.")})` : ""}{e.og ? ` (${t("leagueActivity.og", "o.g.")})` : ""} <IconText text={icon[e.kind]} size={13} />{e.assist && <div style={{ fontSize: "var(--fs-xs)", color: "var(--text3)" }}>{t("leaders.assistBy", { name: e.assist, defaultValue: "assist: {{name}}" })}</div>}</>}</div>
                    <div className="mn" style={{ textAlign: "center", color: "var(--text3)" }}>{e.min}</div>
                    <div>{e.side === "a" && <><IconText text={icon[e.kind]} size={13} /> {e.player ?? "—"}{e.pen ? ` (${t("leagueActivity.pen", "pen.")})` : ""}{e.og ? ` (${t("leagueActivity.og", "o.g.")})` : ""}{e.assist && <div style={{ fontSize: "var(--fs-xs)", color: "var(--text3)" }}>{t("leaders.assistBy", { name: e.assist, defaultValue: "assist: {{name}}" })}</div>}</>}</div>
                  </div>
                ))}
              </CardBody>
            </Card>
            <Card style={{ marginBottom: 14 }}>
              <CardHead title={t("match.stats", "Statistics")} />
              <CardBody>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: "var(--fs-sm)", fontWeight: 800, marginBottom: 10 }}>
                  <span>{m.home.team}</span><span>{m.away.team}</span>
                </div>
                {STATS.filter((k) => m.stats?.[k]).map((k) => (
                  <StatBar key={k} label={t(`match.stat.${k}`, STAT_LABELS[k])} h={m.stats[k][0]} a={m.stats[k][1]} pct={k === "possession" || k === "passPct"} />
                ))}
              </CardBody>
            </Card>
          </div>
          <Card>
            <CardHead title={t("match.lineups", "Line-ups")} />
            <CardBody>
              {m.lineups
                ? <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(220px,1fr))", gap: 16 }}>
                    {m.lineups.h && <Lineup team={m.home.team} lineup={m.lineups.h} />}
                    {m.lineups.a && <Lineup team={m.away.team} lineup={m.lineups.a} />}
                  </div>
                : <div className="dash-empty">{t("match.noLineups", "Line-ups pending.")}</div>}
            </CardBody>
          </Card>
        </div>
        <MatchVideo m={m} video={videoForMatch(m)} />
      </div>
    </div>
  );
};

export default CountryMatchPage;
