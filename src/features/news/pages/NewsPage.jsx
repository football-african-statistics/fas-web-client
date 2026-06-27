import { useTranslation } from "react-i18next";
import PageHero from "../../../components/molecules/PageHero";
import { Card, CardHead } from "../../../components/atoms/Card";

const featured = [
  { icon: "🏟", cat: "AFCON 2025", title: "Morocco confirms all six stadiums ready for AFCON 2025", meta: "2 hours ago · CAF" },
  { icon: "⚽", cat: "Transfers", title: "Osimhen set for AFCON return after Galatasaray loan", meta: "5 hours ago · Transfers" },
  { icon: "🏆", cat: "Awards", title: "Achraf Hakimi named CAF African Player of the Year 2024", meta: "1 day ago · Awards" },
];

const headlines = [
  { title: "Cameroon name 26-man squad for AFCON 2025 — Onana included", meta: "3h ago · National Teams" },
  { title: "CAF Champions League: Coton Sport stun Raja Casablanca in QF first leg", meta: "6h ago · CAF CL" },
  { title: "Winter transfer window opens: 12 African deals on day one", meta: "8h ago · Transfers" },
  { title: "Senegal top WC Qualifiers Group C with perfect record", meta: "12h ago · WC Qualifiers" },
  { title: "Nigeria's NPFL announces new broadcast partnership", meta: "1d ago · Domestic" },
  { title: "Egypt's Al Ahly chasing record-extending 15th CAF title", meta: "1d ago · CAF CL" },
];

const NewsPage = () => {
  const { t } = useTranslation();
  return (
  <div>
    <PageHero
      style={{ background: "linear-gradient(135deg,#0a0a02 0%,#0e0e04 100%)" }}
      eyebrow={t("p5.news.eyebrow")}
      title="📰 African Football News"
      subtitle={t("p5.news.sub")}
    />
    <div className="wrap">
      <div className="grid-3" style={{ marginBottom: 20 }}>
        {featured.map((n) => (
          <div className="news-card" key={n.title}>
            <div className="news-img">{n.icon}</div>
            <div className="news-body">
              <div className="news-cat">{n.cat}</div>
              <div className="news-title">{n.title}</div>
              <div className="news-meta">{n.meta}</div>
            </div>
          </div>
        ))}
      </div>

      <Card style={{ maxWidth: 820 }}>
        <CardHead title={t("p5.news.latest")} />
        <div style={{ padding: "4px 16px" }}>
          {headlines.map((h, i) => (
            <div className="news-list-item" key={h.title}>
              <div className="nli-num">{String(i + 1).padStart(2, "0")}</div>
              <div>
                <div className="nli-title">{h.title}</div>
                <div className="nli-meta">{h.meta}</div>
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  </div>
  );
};

export default NewsPage;
