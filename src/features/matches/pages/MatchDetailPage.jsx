import PropTypes from "prop-types";
import { useParams, Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import MediaGallery from "../../media/components/MediaGallery";
import RelatedNews from "../../news/components/RelatedNews";
import Breadcrumb from "../../../components/molecules/Breadcrumb";
import { Card, CardHead } from "../../../components/atoms/Card";
import Badge from "../../../components/atoms/Badge";
import { findMatch } from "../data/fixtures";
import {
  useMatch,
  useMatchEvents,
  useMatchLineups,
  useTeamMatchStatistics,
} from "../hooks/useMatches";
import { useMatchContext } from "../hooks/useMatchContext";
import { useMatchRefereeCrew } from "../../officials/hooks/useOfficials";
import { usePlayerLookup } from "../../competitions/hooks/useEntityLookup";
import { toMatchCard, scorerEvents, statRows } from "../utils/matchHelpers";
import { fullName } from "../../../lib/entityFormat";
import { IconText } from "../../../components/atoms/Icon";

const ROLE_LABELS = {
  MAIN: "Referee",
  ASSISTANT_1: "Assistant 1",
  ASSISTANT_2: "Assistant 2",
  FOURTH_OFFICIAL: "Fourth official",
  VAR: "VAR",
  AVAR: "AVAR",
};

/** Cabecera con marcador, sede y fecha. */
const MatchHeader = ({ match, isResult }) => (
  <Card style={{ marginBottom: 16 }}>
    <div style={{ padding: "20px 16px", textAlign: "center" }}>
      <Badge variant="blue">{match.league}</Badge>
      <div style={{ display: "grid", gridTemplateColumns: "1fr auto 1fr", alignItems: "center", gap: 12, marginTop: 14 }}>
        <div>
          <div style={{ fontSize: 40 }}>{match.homeCrest}</div>
          <div style={{ fontWeight: 800, marginTop: 6 }}>{match.home}</div>
        </div>
        <div style={{ fontFamily: "var(--head)", fontWeight: 900, fontSize: 40 }}>
          {isResult ? <span className="mn">{match.homeGoals} - {match.awayGoals}</span> : <span style={{ fontSize: 16, color: "var(--text3)" }}>{match.date}<br />{match.time}</span>}
        </div>
        <div>
          <div style={{ fontSize: 40 }}>{match.awayCrest}</div>
          <div style={{ fontWeight: 800, marginTop: 6 }}>{match.away}</div>
        </div>
      </div>
      <div style={{ fontSize: 12, color: "var(--text3)", marginTop: 14 }}>
        {match.apiStatus === "LIVE" ? "Live" : isResult ? "Full time" : "Kick-off"} · {match.venue} · {match.date}{match.time ? ` · ${match.time}` : ""}
      </div>
    </div>
  </Card>
);

MatchHeader.propTypes = { match: PropTypes.object.isRequired, isResult: PropTypes.bool };

/** Listado simple de líneas dentro de una Card. */
const LinesCard = ({ title, lines, empty }) => (
  <Card>
    <CardHead title={title} />
    <div style={{ padding: "8px 16px 14px" }}>
      {lines.length
        ? lines.map((l, i) => <div key={i} style={{ padding: "6px 0", borderBottom: "1px solid var(--border)", fontSize: 13 }}>{l}</div>)
        : <div className="dash-empty">{empty}</div>}
    </div>
  </Card>
);

LinesCard.propTypes = { title: PropTypes.string.isRequired, lines: PropTypes.arrayOf(PropTypes.node).isRequired, empty: PropTypes.string };

/** Ficha de partido con datos reales de la API. */
const ApiMatchDetail = ({ id }) => {
  const { t } = useTranslation();
  const match = useMatch(id);
  const ctx = useMatchContext();
  const player = usePlayerLookup();
  // Sin `matchId`: en la API de dev `matchEvents(matchId:)` responde BAD_REQUEST
  // (nov. 2026); se descargan todos y `scorerEvents` filtra por partido.
  const events = useMatchEvents({ page: 1, limit: 1000 });
  const lineups = useMatchLineups(id);
  const teamStats = useTeamMatchStatistics(id);
  const crew = useMatchRefereeCrew(id);

  if (match.isLoading) return <div className="wrap"><div className="dash-empty">{t("comp.loading")}</div></div>;
  if (!match.data) return <NotFound />;

  const card = toMatchCard(match.data, { teamName: ctx.teamName, venueName: ctx.venueName, league: ctx.leagueOf(match.data) });
  const isResult = card.status === "result" || card.apiStatus === "LIVE";
  const scorers = scorerEvents(events.data?.items, id, (pid) => fullName(player(pid)) || undefined);
  const stats = statRows(teamStats.data, card.homeTeamId, card.awayTeamId);
  const lineupOf = (teamId) =>
    (lineups.data ?? [])
      .filter((l) => l.teamId === teamId && l.role === "STARTER")
      .map((l) => `${l.shirtNumber ?? "—"} · ${l.playerName ?? (fullName(player(l.playerId)) || "—")}${l.isCaptain ? " (C)" : ""}`);

  return (
    <div>
      <Breadcrumb items={[{ label: "Match Center", to: "/matches" }, { label: card.league }, { label: `${card.home} vs ${card.away}` }]} />
      <div className="wrap">
        <MatchHeader match={card} isResult={isResult} />
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }} className="grid-2">
          <LinesCard
            title={t("matches.scorers", "Goalscorers")}
            lines={scorers.map((g) => <Link key={g.id} to={`/match-event/${g.id}`} style={{ color: "inherit" }}><IconText text={`⚽ ${g.text}`} size={13} /></Link>)}
            empty={isResult ? "No goals." : "Match not played yet."}
          />
          <Card>
            <CardHead title={t("matches.stats", "Match stats")} />
            <div style={{ padding: "8px 16px 14px", fontSize: 13, color: "var(--text2)" }}>
              {stats.length
                ? stats.map((r) => <div key={r.label} className="info-row"><span className="ik">{r.label}</span><span className="iv">{r.value}</span></div>)
                : <div className="dash-empty">{isResult ? "No stats recorded." : "Stats available after kick-off."}</div>}
            </div>
          </Card>
          <LinesCard title={`${t("matches.lineup", "Line-up")} · ${card.home}`} lines={lineupOf(card.homeTeamId)} empty="Line-up not published." />
          <LinesCard title={`${t("matches.lineup", "Line-up")} · ${card.away}`} lines={lineupOf(card.awayTeamId)} empty="Line-up not published." />
          <LinesCard
            title={t("matches.officials", "Match officials")}
            lines={(crew.data ?? []).map((a) => `${ROLE_LABELS[a.role] ?? a.role}: ${a.refereeName ?? "—"}`)}
            empty="Officials not published."
          />
        </div>
        <div style={{ marginTop: 14 }}>
          <MediaGallery ownerType="MATCH" ownerId={id} hideWhenEmpty />
          <div style={{ marginTop: 14 }} />
          <RelatedNews entityType="MATCH" entityId={id} />
        </div>
      </div>
    </div>
  );
};

ApiMatchDetail.propTypes = { id: PropTypes.string.isRequired };

const NotFound = () => {
  const { t } = useTranslation();
  return (
    <div className="wrap" style={{ padding: "60px 20px", textAlign: "center" }}>
      <h1 style={{ fontSize: 20, fontWeight: 800 }}>{t("matches.notFound", "Match not found")}</h1>
      <Link to="/matches" className="dash-btn dash-btn-g" style={{ textDecoration: "none", marginTop: 16, display: "inline-block" }}>Back to Match Center</Link>
    </div>
  );
};

/**
 * Ficha de partido — marcador, sede, goleadores y estadísticas. Los ids de los
 * partidos de ejemplo (`data/fixtures.js`) muestran la ficha mock; cualquier
 * otro id se busca en la API.
 */
const MatchDetailPage = () => {
  const { t } = useTranslation();
  const { id } = useParams();
  const match = findMatch(id);

  if (!match) return <ApiMatchDetail id={id} />;

  const isResult = match.status === "result";

  return (
    <div>
      <Breadcrumb items={[{ label: "Match Center", to: "/matches" }, { label: match.league }, { label: `${match.home} vs ${match.away}` }]} />
      <div className="wrap">
        <MatchHeader match={match} isResult={isResult} />

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }} className="grid-2">
          <LinesCard
            title={t("matches.scorers", "Goalscorers")}
            lines={isResult && match.scorers?.length ? match.scorers.map((s) => <IconText key={s} text={`⚽ ${s}`} size={13} />) : []}
            empty={isResult ? "No goals." : "Match not played yet."}
          />
          <Card>
            <CardHead title={t("matches.stats", "Match stats")} />
            <div style={{ padding: "8px 16px 14px", fontSize: 13, color: "var(--text2)" }}>
              {isResult ? (
                <>
                  <div className="info-row"><span className="ik">Possession</span><span className="iv">54% - 46%</span></div>
                  <div className="info-row"><span className="ik">Shots</span><span className="iv">14 - 9</span></div>
                  <div className="info-row"><span className="ik">Corners</span><span className="iv">6 - 4</span></div>
                </>
              ) : <div className="dash-empty">Stats available after kick-off.</div>}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default MatchDetailPage;
