import { useState } from "react";
import { useTranslation } from "react-i18next";
import CrudPanel from "../../locations/components/CrudPanel";
import Badge from "../../../components/atoms/Badge";
import { formatDayMonthYear } from "../../../lib/dateTime";
import { NEWS_CATEGORIES, NEWS_STATUSES, NEWS_ENTITY_TYPES } from "../api/newsApi";
import { useAdminNews, useCreateNews, useUpdateNews, useDeleteNews } from "../hooks/useNewsApi";

const LIMIT = 15;
const label = (v) => v.charAt(0) + v.slice(1).toLowerCase().replace(/_/g, " ");
const options = (values) => values.map((v) => ({ value: v, label: label(v) }));
const STATUS_BADGE = { PUBLISHED: "green", DRAFT: "gold", ARCHIVED: "dim" };

/**
 * FAS-043 — Gestión de noticias de la redacción contra la API (`news`,
 * `newsCreate`, `newsUpdate`, `newsDelete`; SUPER_ADMIN o MEDIA). Solo las
 * PUBLISHED se muestran en la web pública (/news). El cuerpo es texto: cada
 * línea es un párrafo. Categoría y estado son obligatorios porque
 * `newsUpdate` los vuelve a GENERAL / DRAFT si no se envían.
 */
const NewsAdmin = () => {
  const { t } = useTranslation();
  const [page, setPage] = useState(1);
  const news = useAdminNews({ page, limit: LIMIT });
  const create = useCreateNews();
  const update = useUpdateNews();
  const remove = useDeleteNews();

  return (
    <CrudPanel
      id="newsAdmin"
      title={t("sections.newsAdmin")}
      icon="newspaper"
      permission={["platform:configure", "content:moderate"]}
      createLabel="Create article"
      empty="No articles yet — create one above."
      rows={news.data?.items ?? []}
      loading={news.isLoading}
      loadError={news.isError ? news.error?.message : undefined}
      page={page}
      totalPages={news.data?.meta?.totalPages ?? 1}
      onPageChange={setPage}
      busy={create.isPending || update.isPending || remove.isPending}
      fields={[
        { name: "title", label: "Title", required: true, placeholder: "Headline" },
        { name: "category", label: "Category", type: "select", required: true, placeholder: "Select category", options: options(NEWS_CATEGORIES) },
        { name: "status", label: "Status", type: "select", required: true, placeholder: "Select status", options: options(NEWS_STATUSES) },
        { name: "summary", label: "Summary", placeholder: "Short teaser (optional)" },
        { name: "body", label: "Body", type: "textarea", required: true, placeholder: "Article text — one paragraph per line" },
        { name: "coverImageUrl", label: "Cover image URL", type: "url", placeholder: "https://… (optional)" },
        { name: "relatedEntityType", label: "Linked to", type: "select", placeholder: "Nothing (optional)", options: options(NEWS_ENTITY_TYPES) },
        { name: "relatedEntityId", label: "Linked entity ID", placeholder: "UUID of the player, team, match or competition" },
      ]}
      columns={[
        { key: "title", label: "Title" },
        { key: "category", label: "Category", align: "center", render: (r) => <Badge variant="blue">{label(r.category)}</Badge> },
        { key: "status", label: "Status", align: "center", render: (r) => <Badge variant={STATUS_BADGE[r.status] ?? "dim"}>{label(r.status)}</Badge> },
        { key: "publishedAt", label: "Date", align: "center", render: (r) => <span className="mn">{formatDayMonthYear(r.publishedAt ?? r.createdAt)}</span> },
      ]}
      toFormValues={(r) => ({
        title: r.title,
        category: r.category,
        status: r.status,
        summary: r.summary ?? "",
        body: r.body ?? "",
        coverImageUrl: r.coverImageUrl ?? "",
        relatedEntityType: r.relatedEntityType ?? "",
        relatedEntityId: r.relatedEntityId ?? "",
      })}
      onCreate={(values) => create.mutateAsync(values)}
      onUpdate={(id, values) => update.mutateAsync({ id, ...values })}
      onDelete={(id) => remove.mutateAsync(id)}
    />
  );
};

export default NewsAdmin;
