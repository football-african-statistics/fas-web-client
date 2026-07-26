import { useCallback } from "react";
import { useSelector, useDispatch } from "react-redux";
import { useTranslation } from "react-i18next";
import CrudPanel from "../../locations/components/CrudPanel";
import Badge from "../../../components/atoms/Badge";
import { selectNews, addNews, updateNews, removeNews } from "../../../app/slices/dataSlice";

/**
 * FAS-043 — Gestión de publicación de noticias. Estados borrador/publicado; solo
 * las publicadas se muestran en la página pública de noticias (FAS-042). Contra
 * el store mock (dataSlice.newsArticles). El cuerpo es un campo de texto simple;
 * el editor enriquecido queda pendiente del backend.
 */
const NewsAdmin = () => {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const articles = useSelector(selectNews);

  const toFormValues = useCallback((r) => ({
    title: r.title,
    category: r.category,
    country: r.country || "",
    status: r.status,
    body: r.body || "",
  }), []);

  return (
    <CrudPanel
      id="newsAdmin"
      title={t("sections.newsAdmin")}
      icon="📰"
      permission="content:moderate"
      createLabel="Create article"
      empty="No articles yet — create one above."
      rows={articles}
      fields={[
        { name: "title", label: "Title", required: true, placeholder: "Headline" },
        { name: "category", label: "Category", type: "select", placeholder: "Select category", options: [
          { value: "AFCON", label: "AFCON" }, { value: "Transfers", label: "Transfers" },
          { value: "CAF CL", label: "CAF CL" }, { value: "National Teams", label: "National Teams" },
          { value: "Domestic", label: "Domestic" }, { value: "Awards", label: "Awards" }, { value: "General", label: "General" },
        ] },
        { name: "country", label: "Country", placeholder: "Optional" },
        { name: "status", label: "Status", type: "select", placeholder: "Select status", options: [
          { value: "draft", label: "Draft" }, { value: "published", label: "Published" },
        ] },
        { name: "body", label: "Body", placeholder: "Article text" },
      ]}
      columns={[
        { key: "title", label: "Title" },
        { key: "category", label: "Category", align: "center", render: (r) => <Badge variant="blue">{r.category}</Badge> },
        { key: "country", label: "Country", render: (r) => r.country || "—" },
        { key: "status", label: "Status", align: "center", render: (r) => <Badge variant={r.status === "published" ? "green" : "gold"}>{r.status}</Badge> },
        { key: "createdAt", label: "Date", align: "center", render: (r) => <span className="mn">{r.createdAt}</span> },
      ]}
      toFormValues={toFormValues}
      onCreate={(v) => Promise.resolve(dispatch(addNews(v)))}
      onUpdate={(rid, changes) => Promise.resolve(dispatch(updateNews({ id: rid, changes })))}
      onDelete={(rid) => Promise.resolve(dispatch(removeNews(rid)))}
    />
  );
};

export default NewsAdmin;
