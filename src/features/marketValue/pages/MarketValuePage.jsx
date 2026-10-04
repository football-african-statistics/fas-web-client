import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import PageHero from "../../../components/molecules/PageHero";
import Badge from "../../../components/atoms/Badge";
import { Card, CardHead } from "../../../components/atoms/Card";
import { usePlayers } from "../../players/hooks/usePlayers";
import { useTeams } from "../../teams/hooks/useTeams";
import { fullName, formatValue } from "../../../lib/entityFormat";

const TOP = 20;

const players = [
  { rank: 1, name: "Victor Osimhen", club: "Galatasaray 🇹🇷 · ST", value: "€110M", trend: "up", trendV: "+€10M" },
  { rank: 2, name: "Achraf Hakimi", club: "PSG 🇫🇷 · RB", value: "€80M", trend: "up", trendV: "+€5M" },
  { rank: 3, name: "Mohammed Kudus", club: "West Ham 🏴 · AM", value: "€60M", trend: "up", trendV: "+€8M" },
  { rank: 4, name: "A-F. Zambo Anguissa", club: "SSC Napoli 🇮🇹 · CM", value: "€55M", trend: "down", trendV: "−€3M" },
  { rank: 5, name: "Serhou Guirassy", club: "Dortmund 🇩🇪 · ST", value: "€45M", trend: "up", trendV: "+€12M" },
  { rank: 6, name: "Ademola Lookman", club: "Atalanta 🇮🇹 · FW", value: "€42M", trend: "up", trendV: "+€6M" },
  { rank: 7, name: "Ernest Nuamah", club: "Lyon 🇫🇷 · LW", value: "€35M", trend: "down", trendV: "−€2M" },
  { rank: 8, name: "Sébastien Haller", club: "Dortmund 🇩🇪 · ST", value: "€18M", trend: "down", trendV: "−€7M" },
];

/**
 * Ranking de valor de mercado. API-first: los jugadores con `marketValue`,
 * de mayor a menor (top 20). La API no guarda el histórico del valor, así que
 * la tendencia se muestra aparte con datos de ejemplo (badge "Demo") hasta que
 * el backend lo exponga.
 */
const MarketValuePage = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const apiPlayers = usePlayers({ page: 1, limit: 1000 });
  const apiTeams = useTeams({ page: 1, limit: 500 });
  const teamName = (id) => (apiTeams.data?.items ?? []).find((tm) => tm.id === id)?.name;
  const ranked = (apiPlayers.data?.items ?? [])
    .filter((p) => p.marketValue)
    .sort((a, b) => b.marketValue - a.marketValue)
    .slice(0, TOP)
    .map((p, i) => ({
      rank: i + 1,
      id: p.id,
      name: fullName(p),
      club: [teamName(p.teamId) ?? "Free agent", p.position].filter(Boolean).join(" · "),
      value: formatValue(p.marketValue),
    }));
  const usingApi = ranked.length > 0;
  const rows = usingApi ? ranked : players;
  return (
    <div>
      <PageHero
        style={{ background: "var(--bg2)" }}
        eyebrow={t("p5.mv.eyebrow")}
        title="📈 Market Value Rankings"
        subtitle={usingApi ? t("p5.mv.subLive", "Players ranked by their current market value on FAS.") : t("p5.mv.sub")}
        badges={usingApi ? <Badge variant="green">Top {ranked.length}</Badge> : <><Badge variant="green">{t("p5.mv.bTop100")}</Badge><Badge variant="gold">{t("p5.mv.bLive")}</Badge></>}
      />
      <div className="wrap">
        <Card style={{ maxWidth: 760 }}>
          <CardHead title={t("p5.mv.title")} right={<Badge variant="green">{usingApi ? `Top ${ranked.length}` : t("p5.mv.bTop8")}</Badge>} />
          <div style={{ padding: "4px 16px" }}>
            {rows.map((p) => (
              <div className="mv-row" key={p.rank} onClick={() => navigate(p.id ? `/player/${p.id}` : "/player")}>
                <div className="mv-rank">{p.rank}</div>
                <div style={{ flex: 1 }}>
                  <div className="mv-name">{p.name}</div>
                  <div className="mv-club">{p.club}</div>
                </div>
                <div>
                  <div className="mv-value">{p.value}</div>
                  {p.trend && (
                    <div className={`mv-sub mv-trend ${p.trend === "up" ? "mv-up" : "mv-down"}`}>
                      {p.trend === "up" ? "▲" : "▼"} {p.trendV}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
          <div style={{ padding: "10px 16px", fontSize: 10, color: "var(--text3)", borderTop: "1px solid var(--border)" }}>
            {t("p5.mv.footerPre")}<span style={{ color: "var(--blue)", cursor: "pointer" }}>{t("p5.mv.footerLink")}</span>
          </div>
        </Card>
        {usingApi && (
          <Card style={{ maxWidth: 760, marginTop: 14 }}>
            <CardHead
              title={t("p5.mv.trendsTitle", "Value trends")}
              right={<Badge variant="dim" title={t("demo.hint", "Sample content until the API provides this data")}>{t("demo.badge", "Demo data")}</Badge>}
            />
            <div style={{ padding: "4px 16px" }}>
              {players.map((p) => (
                <div className="mv-row" key={p.rank}>
                  <div className="mv-rank">{p.rank}</div>
                  <div style={{ flex: 1 }}>
                    <div className="mv-name">{p.name}</div>
                    <div className="mv-club">{p.club}</div>
                  </div>
                  <div>
                    <div className="mv-value">{p.value}</div>
                    <div className={`mv-sub mv-trend ${p.trend === "up" ? "mv-up" : "mv-down"}`}>
                      {p.trend === "up" ? "▲" : "▼"} {p.trendV}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        )}
      </div>
    </div>
  );
};

export default MarketValuePage;
