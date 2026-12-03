import { useQuery, useMutation, useQueryClient, keepPreviousData } from "@tanstack/react-query";
import { fetchNews, fetchNewsItem, createNews, updateNews, deleteNews } from "../api/newsApi";

/** Claves de cache de react-query para las noticias de la redacción. */
export const newsKeys = {
  all: ["news"],
  list: (params) => ["news", "list", params],
  detail: (id) => ["news", "detail", id],
};

/** Cuántas noticias publicadas se traen para la web pública. */
export const PUBLIC_NEWS_LIMIT = 100;

/**
 * Noticias publicadas (web pública). Si la API falla, `data` queda vacío y la
 * web sigue con las generadas. `enabled: false` aplaza la petición (p. ej. el
 * buscador sin término).
 */
export function usePublishedNews({ enabled = true } = {}) {
  return useQuery({
    queryKey: newsKeys.list({ status: "PUBLISHED", limit: PUBLIC_NEWS_LIMIT }),
    queryFn: ({ signal }) => fetchNews({ status: "PUBLISHED", limit: PUBLIC_NEWS_LIMIT, signal }),
    staleTime: 60_000,
    enabled,
  });
}

/** Lista paginada para el panel de administración (todas, incluidos borradores). */
export function useAdminNews({ page = 1, limit = 15, status } = {}) {
  return useQuery({
    queryKey: newsKeys.list({ page, limit, status: status ?? "any", admin: true }),
    queryFn: ({ signal }) => fetchNews({ page, limit, status, auth: true, signal }),
    placeholderData: keepPreviousData,
  });
}

/** Una noticia por id (para abrir un artículo que no está en la lista). */
export function useNewsItem(id, { enabled = true } = {}) {
  return useQuery({
    queryKey: newsKeys.detail(id),
    queryFn: ({ signal }) => fetchNewsItem(id, { signal }),
    enabled: Boolean(id) && enabled,
  });
}

const invalidateNews = (qc) => qc.invalidateQueries({ queryKey: newsKeys.all });

export function useCreateNews() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: createNews, onSuccess: () => invalidateNews(qc) });
}

export function useUpdateNews() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: updateNews, onSuccess: () => invalidateNews(qc) });
}

export function useDeleteNews() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: deleteNews, onSuccess: () => invalidateNews(qc) });
}
