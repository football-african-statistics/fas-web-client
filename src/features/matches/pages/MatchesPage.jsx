import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import PageHero from "../../../components/molecules/PageHero";
import { Card } from "../../../components/atoms/Card";
import Badge from "../../../components/atoms/Badge";
import { MATCHES } from "../data/fixtures";

/** Match Center — resultados y próximos partidos. Clic en un partido abre su ficha. */
const MatchesPage = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [tab, setTab] = useState("result"); // result | fixture

  const rows = MATCHES.filter((m) => m.status === tab);

  return (
    <div>
      <PageHero
        style={{ background: "linear-gradient(135deg,#02080f 0%,#06121c 100%)" }}
        eyebrow={t("matches.eyebrow", "Match Center")}
        title="📅 Fixtures & Results"
        subtitle={t("matches.sub", "Latest results and upcoming fixtures across African football.")}
      />
      <div className="wrap">
        <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
          <button type="button" className={`dash-btn ${tab === "result" ? "dash-btn-g" : "dash-btn-o"}`} onClick={() => setTab("result")}>Results</button>
          <button type="button" className={`dash-btn ${tab === "fixture" ? "dash-btn-g" : "dash-btn-o"}`} onClick={() => setTab("fixture")}>Fixtures</button>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 10, maxWidth: 720 }}>
          {rows.map((m) => (
            <Card key={m.id} style={{ cursor: "pointer" }} onClick={() => navigate(`/match/${m.id}`)}>
              <div style={{ padding: "12px 16px" }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
                  <Badge variant="blue">{m.league}</Badge>
                  <span style={{ fontSize: 11, color: "var(--text3)" }}>{m.date}{m.time ? ` · ${m.time}` : ""}</span>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr auto 1fr", alignItems: "center", gap: 10 }}>
                  <div style={{ textAlign: "right", fontWeight: 700 }}>{m.home} <span style={{ fontSize: 18 }}>{m.homeCrest}</span></div>
                  <div style={{ fontFamily: "var(--head)", fontWeight: 900, fontSize: 18, minWidth: 64, textAlign: "center" }}>
                    {m.status === "result" ? <span className="mn">{m.homeGoals} - {m.awayGoals}</span> : <span style={{ fontSize: 12, color: "var(--text3)" }}>vs</span>}
                  </div>
                  <div style={{ textAlign: "left", fontWeight: 700 }}><span style={{ fontSize: 18 }}>{m.awayCrest}</span> {m.away}</div>
                </div>
              </div>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
};

export default MatchesPage;
