import PropTypes from "prop-types";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Card, CardHead } from "../../../components/atoms/Card";
import Badge from "../../../components/atoms/Badge";
import { usePublishedNews } from "../hooks/useNewsApi";

/**
 * Noticias de la redacción (API `news`) vinculadas a una entidad
 * (`relatedEntityType` + `relatedEntityId`). La API no filtra por entidad, así
 * que se filtra la lista pública ya cacheada. Sin noticias, no pinta nada.
 */
const RelatedNews = ({ entityType, entityId, limit = 5 }) => {
  const { t, i18n } = useTranslation();
  const news = usePublishedNews({ enabled: Boolean(entityId) });
  const items = (news.data?.items ?? [])
    .filter((a) => a.status === "PUBLISHED" && a.relatedEntityType === entityType && a.relatedEntityId === entityId)
    .sort((a, b) => String(b.publishedAt ?? b.createdAt).localeCompare(String(a.publishedAt ?? a.createdAt)))
    .slice(0, limit);
  if (!entityId || items.length === 0) return null;

  const fmt = (d) => (d ? new Date(d).toLocaleDateString(i18n.language, { day: "numeric", month: "short", year: "numeric" }) : "");

  return (
    <Card>
      <CardHead title={`📰 ${t("news.related", "Related news")}`} right={<Badge variant="green">{items.length}</Badge>} />
      <div style={{ padding: "4px 14px 10px" }}>
        {items.map((a, i) => (
          <Link
            key={a.id}
            to={`/news/${a.id}`}
            style={{ display: "block", padding: "10px 0", color: "var(--text)", textDecoration: "none", borderBottom: i < items.length - 1 ? "1px solid var(--border)" : "none" }}
          >
            <div style={{ fontSize: "var(--fs-xs)", color: "var(--text3)" }}>{fmt(a.publishedAt ?? a.createdAt)}</div>
            <div style={{ fontSize: 13, fontWeight: 700, marginTop: 2 }}>{a.title}</div>
            {a.summary && <div style={{ fontSize: "var(--fs-sm)", color: "var(--text2)", marginTop: 2 }}>{a.summary}</div>}
          </Link>
        ))}
      </div>
    </Card>
  );
};

RelatedNews.propTypes = {
  entityType: PropTypes.oneOf(["PLAYER", "TEAM", "MATCH", "COMPETITION"]).isRequired,
  entityId: PropTypes.string,
  limit: PropTypes.number,
};

export default RelatedNews;
