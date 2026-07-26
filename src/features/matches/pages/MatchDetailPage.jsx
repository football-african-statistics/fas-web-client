import { useParams, Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import Breadcrumb from "../../../components/molecules/Breadcrumb";
import { Card, CardHead } from "../../../components/atoms/Card";
import Badge from "../../../components/atoms/Badge";
import { findMatch } from "../data/fixtures";

/** Ficha de partido — marcador, sede, goleadores y estadísticas (mock). */
const MatchDetailPage = () => {
  const { t } = useTranslation();
  const { id } = useParams();
  const match = findMatch(id);

  if (!match) {
    return (
      <div className="wrap" style={{ padding: "60px 20px", textAlign: "center" }}>
        <h1 style={{ fontSize: 20, fontWeight: 800 }}>{t("matches.notFound", "Match not found")}</h1>
        <Link to="/matches" className="dash-btn dash-btn-g" style={{ textDecoration: "none", marginTop: 16, display: "inline-block" }}>Back to Match Center</Link>
      </div>
    );
  }

  const isResult = match.status === "result";

  return (
    <div>
      <Breadcrumb items={[{ label: "Match Center", to: "/matches" }, { label: match.league }, { label: `${match.home} vs ${match.away}` }]} />
      <div className="wrap">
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
              {isResult ? "Full time" : "Kick-off"} · {match.venue} · {match.date}{match.time ? ` · ${match.time}` : ""}
            </div>
          </div>
        </Card>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }} className="grid-2">
          <Card>
            <CardHead title={t("matches.scorers", "Goalscorers")} />
            <div style={{ padding: "8px 16px 14px" }}>
              {isResult && match.scorers?.length
                ? match.scorers.map((s, i) => <div key={i} style={{ padding: "6px 0", borderBottom: "1px solid var(--border)", fontSize: 13 }}>⚽ {s}</div>)
                : <div className="dash-empty">{isResult ? "No goals." : "Match not played yet."}</div>}
            </div>
          </Card>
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
