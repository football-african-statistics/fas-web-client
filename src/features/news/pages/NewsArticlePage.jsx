import { Link, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Card, CardHead, CardBody } from "../../../components/atoms/Card";
import Badge from "../../../components/atoms/Badge";
import EntityLogo from "../../../components/atoms/EntityLogo";
import { formatDayMonthYear } from "../../../lib/dateTime";
import { MatchRow, TeamLink } from "../../competitions/components/IntlParts";
import { teamKey } from "../../competitions/data/international";
import { useNewsFeed, fromApiArticle } from "../data/useNews";
import { useNewsItem } from "../hooks/useNewsApi";
import { newsText, newsImage } from "../components/newsText";
import StatusMessage from "../../../components/molecules/StatusMessage";
import { usePageCrumb } from "../../../components/organisms/breadcrumbs";

/** Los artículos de la API tienen id UUID; las noticias generadas, un slug. */
const isApiId = (id) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(id));

/**
 * Artículo de una noticia (`/news/:id`): imagen, categoría, fecha, título y
 * texto; los partidos o grupos de los que habla; enlaces a sus fichas
 * (competición, clasificación, club) y más noticias. Un artículo publicado
 * que no está en la lista (más antiguo) se pide a la API por id.
 */
const NewsArticlePage = () => {
  const { id } = useParams();
  const { t, i18n } = useTranslation();
  const { news: all, isLoading } = useNewsFeed();
  const listed = all.find((x) => x.id === id) ?? null;
  const single = useNewsItem(id, { enabled: !listed && !isLoading && isApiId(id) });
  const n = listed ?? (single.data?.status === "PUBLISHED" ? fromApiArticle(single.data) : null);
  usePageCrumb(n ? newsText(n, t, i18n.language).title : null);
  if (!n && (isLoading || single.isLoading)) return <div className="wrap"><div className="dash-empty" style={{ marginTop: 12 }}>{t("news.loading", "Loading…")}</div></div>;
  if (!n) return <div className="wrap"><StatusMessage kind="notFound" title={t("news.notFound", "News not found.")} /></div>;
  const x = newsText(n, t, i18n.language);
  const more = all.filter((o) => o.id !== n.id && (o.comp ? o.comp === n.comp : o.cat === n.cat)).slice(0, 5);

  return (
    <div className="wrap">
      <div style={{ marginBottom: 12 }}></div>
      <div className="ov-grid">
        <div style={{ minWidth: 0, display: "grid", gap: 14 }}>
          <Card>
            <CardBody>
              <div style={{ display: "flex", gap: 18, alignItems: "center", flexWrap: "wrap" }}>
                <span className="ct-box" style={{ width: 120, height: 120, display: "flex", alignItems: "center", justifyContent: "center", background: "var(--tile)", border: "1px solid var(--tile-border)", borderRadius: 10 }}>
                  <EntityLogo src={newsImage(n)} name={x.title} size={96} />
                </span>
                <div style={{ flex: 1, minWidth: 220 }}>
                  <div style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 8 }}>
                    <Badge variant="green">{t(`news.cats.${n.cat}`)}</Badge>
                    <span className="mn" style={{ fontSize: 12, color: "var(--text2)" }}>{formatDayMonthYear(n.date)}</span>
                  </div>
                  <h1 style={{ fontFamily: "var(--head)", fontSize: 28, fontWeight: 900, lineHeight: 1.15, margin: 0 }}>{x.title}</h1>
                </div>
              </div>
              <div style={{ marginTop: 16, fontSize: 15, lineHeight: 1.6 }}>
                {x.body.map((p, i) => <p key={i} style={{ margin: "0 0 10px" }}>{p}</p>)}
              </div>
              {n.links.length > 0 && (
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 8 }}>
                  {n.links.map((l) => <Link key={l.key} to={l.to} className="dash-btn dash-btn-o" style={{ textDecoration: "none" }}>{t(`news.links.${l.key}`)} →</Link>)}
                </div>
              )}
            </CardBody>
          </Card>
          {n.matches?.length > 0 && (
            <Card>
              <CardHead title={`⚽ ${t("news.matches", "Matches")}`} />
              <CardBody>{n.matches.map((m) => <MatchRow key={m.id} match={m} gender={n.gender} meta={m.venue} />)}</CardBody>
            </Card>
          )}
          {n.groups?.length > 0 && (
            <Card>
              <CardHead title={`📊 ${t("news.groupWinners", "Group winners")}`} />
              <CardBody>
                {n.groups.map((g) => (
                  <div key={g.name} style={{ display: "flex", alignItems: "center", gap: 10, padding: "5px 0" }}>
                    <span className="ch-lbl" style={{ margin: 0, width: 80 }}>{g.name.replace(/^Group/, t("comp.group", "Group"))}</span>
                    <TeamLink key={teamKey(g.rows[0])} team={g.rows[0]} gender={n.gender} strong />
                    <span className="mn" style={{ marginLeft: "auto", color: "var(--text2)" }}>{g.rows[0].pts} {t("intlComp.th.pts", "Pts")}</span>
                  </div>
                ))}
              </CardBody>
            </Card>
          )}
        </div>
        <Card>
          <CardHead title={t("news.more", "More news")} />
          <div style={{ padding: "4px 16px" }}>
            {more.map((o) => {
              const ox = newsText(o, t, i18n.language);
              return (
                <Link key={o.id} to={`/news/${o.id}`} className="news-list-item" style={{ color: "inherit", alignItems: "center" }}>
                  <EntityLogo src={newsImage(o)} name={ox.title} size={28} />
                  <div>
                    <div className="nli-title">{ox.title}</div>
                    <div className="nli-meta">{formatDayMonthYear(o.date)}</div>
                  </div>
                </Link>
              );
            })}
            {more.length === 0 && <div className="dash-empty">{t("news.none", "No news yet.")}</div>}
          </div>
        </Card>
      </div>
    </div>
  );
};

export default NewsArticlePage;
