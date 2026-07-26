import { useState } from "react";
import { useTranslation } from "react-i18next";
import PageHero from "../../../components/molecules/PageHero";
import { Card, CardHead } from "../../../components/atoms/Card";
import Badge from "../../../components/atoms/Badge";

/**
 * FAS-048 — FAS TV. Reproductor de highlights y videos embebido en la
 * plataforma. Contenido mock; en producción los videos se sirven vía CDN
 * (CloudFront) y el reproductor apunta a esas URLs. Aquí simulamos el reproductor
 * y la lista de videos.
 */
const VIDEOS = [
  { id: "v1", thumb: "🏆", title: "AFCON 2025 — Top 10 Goals of the Group Stage", channel: "FAS TV", views: "128K", date: "2 days ago", duration: "8:42" },
  { id: "v2", thumb: "⚽", title: "Al Ahly 2-1 Zamalek — Cairo Derby Highlights", channel: "FAS TV · CAF CL", views: "94K", date: "4 days ago", duration: "6:15" },
  { id: "v3", thumb: "🌟", title: "Sadio Mané — Every goal of the season", channel: "FAS TV · Players", views: "212K", date: "1 week ago", duration: "11:03" },
  { id: "v4", thumb: "🧤", title: "Best saves — CAF Champions League Matchday 5", channel: "FAS TV · CAF CL", views: "45K", date: "1 week ago", duration: "5:28" },
  { id: "v5", thumb: "🔥", title: "Coton Sport stun Raja — full match highlights", channel: "FAS TV · CAF CL", views: "77K", date: "2 weeks ago", duration: "9:50" },
  { id: "v6", thumb: "🎯", title: "Senegal WC Qualifiers — road to the finals", channel: "FAS TV · National Teams", views: "63K", date: "3 weeks ago", duration: "7:33" },
];

const PlayerControls = () => (
  <div style={{ display: "flex", alignItems: "center", gap: 14, padding: "10px 14px", background: "var(--card2)", borderTop: "1px solid var(--border)", color: "var(--text2)" }}>
    <span style={{ fontSize: 18, cursor: "pointer" }} title="Play/Pause">▶</span>
    <span style={{ fontSize: 16, cursor: "pointer" }} title="Volume">🔊</span>
    <div style={{ flex: 1, height: 4, borderRadius: 2, background: "var(--border)", position: "relative" }}>
      <div style={{ width: "30%", height: "100%", borderRadius: 2, background: "var(--green)" }} />
    </div>
    <span className="mn" style={{ fontSize: 11 }}>2:31 / 8:42</span>
    <span style={{ fontSize: 16, cursor: "pointer" }} title="Fullscreen">⛶</span>
  </div>
);

const FasTvPage = () => {
  const { t } = useTranslation();
  const [current, setCurrent] = useState(VIDEOS[0]);

  return (
    <div>
      <PageHero
        style={{ background: "linear-gradient(135deg,#0a0202 0%,#180606 100%)" }}
        eyebrow={t("fastv.eyebrow", "FAS TV")}
        title="📺 FAS TV"
        subtitle={t("fastv.sub", "Match highlights, player reels and exclusive African football video.")}
        badges={<Badge variant="red">Live & on-demand</Badge>}
      />
      <div className="wrap">
        <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) 320px", gap: 16, alignItems: "start" }} className="fastv-grid">
          {/* Reproductor */}
          <div>
            <Card>
              <div style={{ position: "relative", aspectRatio: "16 / 9", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 72, background: "radial-gradient(circle at center, #241010, #0a0505)" }}>
                <span>{current.thumb}</span>
                <span style={{ position: "absolute", width: 68, height: 68, borderRadius: "50%", background: "rgba(230,57,70,.9)", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 26, cursor: "pointer" }}>▶</span>
              </div>
              <PlayerControls />
              <div style={{ padding: "14px 16px" }}>
                <div style={{ fontFamily: "var(--head)", fontSize: 20, fontWeight: 800 }}>{current.title}</div>
                <div style={{ fontSize: 12, color: "var(--text3)", marginTop: 4 }}>
                  {current.channel} · {current.views} views · {current.date}
                </div>
              </div>
            </Card>
          </div>

          {/* Lista de videos */}
          <Card>
            <CardHead title={t("fastv.upNext", "Up next")} />
            <div style={{ padding: "4px 10px" }}>
              {VIDEOS.map((v) => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => setCurrent(v)}
                  style={{
                    display: "flex", gap: 10, alignItems: "center", width: "100%", textAlign: "left",
                    padding: "8px 6px", background: v.id === current.id ? "var(--card2)" : "transparent",
                    border: "none", borderRadius: 8, cursor: "pointer", color: "inherit",
                  }}
                >
                  <div style={{ position: "relative", width: 72, height: 46, borderRadius: 6, background: "var(--card2)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 24, flexShrink: 0 }}>
                    {v.thumb}
                    <span style={{ position: "absolute", bottom: 2, right: 3, fontSize: 9, background: "rgba(0,0,0,.7)", color: "#fff", padding: "0 3px", borderRadius: 3 }} className="mn">{v.duration}</span>
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: 12, fontWeight: 700, lineHeight: 1.25, overflow: "hidden", display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical" }}>{v.title}</div>
                    <div style={{ fontSize: 10, color: "var(--text3)", marginTop: 2 }}>{v.channel} · {v.views}</div>
                  </div>
                </button>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default FasTvPage;
