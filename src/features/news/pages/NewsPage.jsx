import { Link, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Card, CardHead } from "../../../components/atoms/Card";
import EntityLogo from "../../../components/atoms/EntityLogo";
import PersonHeader from "../../../components/molecules/PersonHeader";
import TabBar from "../../../components/molecules/TabBar";
import { formatDayMonthYear } from "../../../lib/dateTime";
import { useNews } from "../data/useNews";
import { newsText, newsImage } from "../components/newsText";

const CATS = ["international", "league", "editorial"];

/**
 * Noticias (`/news`): las de la redacción (store) y las generadas con datos
 * reales de FAS (competiciones internacionales y ligas), con cabecera de
 * cifras, pestañas por categoría (`?tab=`), destacadas y lista. Cada noticia
 * abre su artículo (`/news/:id`).
 */
const NewsPage = () => {
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  const [params] = useSearchParams();
  const all = useNews();
  const cats = CATS.filter((c) => all.some((n) => n.cat === c));
  const TABS = [{ id: "all", label: t("news.tabs.all", "All"), icon: "📰" }, ...cats.map((c) => ({ id: c, label: t(`news.cats.${c}`), icon: c === "international" ? "🌍" : c === "league" ? "🏆" : "✍️" }))];
  const tab = TABS.some((x) => x.id === params.get("tab")) ? params.get("tab") : "all";
  const list = tab === "all" ? all : all.filter((n) => n.cat === tab);
  const text = (n) => newsText(n, t, lang);
  const [featured, rest] = [list.slice(0, 3), list.slice(3)];

  return (
    <div>
      <PersonHeader
        photo={<span style={{ width: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#fff" }}><EntityLogo src={null} name="CAF" size={72} /></span>}
        name={t("news.title", "African football news")}
        lines={[t("news.sub", "Results, champions, fixtures and league leaders")]}
        stats={[
          { label: t("news.count", "News"), value: all.length, color: "var(--green)" },
          { label: t("news.cats.international", "International"), value: all.filter((n) => n.cat === "international").length },
          { label: t("news.cats.league", "Leagues"), value: all.filter((n) => n.cat === "league").length },
          { label: t("news.competitions", "Competitions"), value: new Set(all.map((n) => n.comp).filter(Boolean)).size },
          { label: t("news.countries", "Countries"), value: new Set(all.map((n) => n.iso).filter(Boolean)).size },
          { label: t("news.updated", "Latest"), value: all[0] ? <span style={{ fontSize: 16 }}>{formatDayMonthYear(all[0].date)}</span> : "—" },
        ]}
        aside={all[0] ? (
          <Link to={`/news/${all[0].id}`} style={{ color: "inherit", display: "flex", flexDirection: "column", alignItems: "center", gap: 6, textAlign: "center" }}>
            <div className="ch-lbl">{t("news.latest", "Latest news")}</div>
            <EntityLogo src={newsImage(all[0])} name={text(all[0]).title} size={56} />
            <div style={{ fontSize: 12, fontWeight: 800 }}>{text(all[0]).title}</div>
          </Link>
        ) : null}
      />

      <div className="wrap">
        <TabBar tabs={TABS} active={tab} />
        <div className="grid-3" style={{ marginBottom: 20 }}>
          {featured.map((n) => {
            const x = text(n);
            return (
              <Link to={`/news/${n.id}`} className="news-card" key={n.id} style={{ color: "inherit" }}>
                <div className="news-img"><EntityLogo src={newsImage(n)} name={x.title} size={88} /></div>
                <div className="news-body">
                  <div className="news-cat">{t(`news.cats.${n.cat}`)}</div>
                  <div className="news-title">{x.title}</div>
                  <div className="news-meta">{formatDayMonthYear(n.date)}</div>
                </div>
              </Link>
            );
          })}
        </div>

        {rest.length > 0 && (
          <Card>
            <CardHead title={t("p5.news.latest", "Latest headlines")} />
            <div style={{ padding: "4px 16px" }}>
              {rest.map((n) => {
                const x = text(n);
                return (
                  <Link to={`/news/${n.id}`} className="news-list-item" key={n.id} style={{ color: "inherit", alignItems: "center" }}>
                    <EntityLogo src={newsImage(n)} name={x.title} size={32} />
                    <div>
                      <div className="nli-title">{x.title}</div>
                      <div className="nli-meta">{formatDayMonthYear(n.date)} · {t(`news.cats.${n.cat}`)}</div>
                    </div>
                  </Link>
                );
              })}
            </div>
          </Card>
        )}
        {list.length === 0 && <div className="dash-empty">{t("news.none", "No news yet.")}</div>}
      </div>
    </div>
  );
};

export default NewsPage;
