import { generatedNews } from "./generatedNews";
import { usePublishedNews } from "../hooks/useNewsApi";

/** Enlace a la ficha de la entidad vinculada a un artículo. */
const ENTITY_LINK = {
  PLAYER: (id) => ({ key: "player", to: `/player/${id}` }),
  TEAM: (id) => ({ key: "club", to: `/club?team=${id}` }),
  MATCH: (id) => ({ key: "match", to: `/match/${id}` }),
  COMPETITION: (id) => ({ key: "competition", to: `/league/${id}` }),
};

/** Artículo de la API (`NewsType`) → noticia con la forma de la web. */
export const fromApiArticle = (a) => {
  const link = a.relatedEntityId ? ENTITY_LINK[a.relatedEntityType]?.(a.relatedEntityId) : null;
  return {
    id: a.id,
    date: a.publishedAt ?? a.createdAt,
    cat: "editorial",
    kind: "article",
    article: a,
    logo: a.coverImageUrl ?? null,
    links: link ? [link] : [],
    params: {},
  };
};

const newestFirst = (a, b) => String(b.date).localeCompare(String(a.date));

/**
 * Noticias de la web: las publicadas por la redacción (API `news`) y las
 * generadas con datos reales, de la más reciente a la más antigua.
 * `isLoading` es true mientras llegan las de la API; si la API falla, quedan
 * solo las generadas.
 */
export function useNewsFeed() {
  const api = usePublishedNews();
  const editorial = (api.data?.items ?? []).filter((a) => a.status === "PUBLISHED").map(fromApiArticle);
  return { news: [...editorial, ...generatedNews()].sort(newestFirst), isLoading: api.isLoading };
}

/** Lista de noticias (ver useNewsFeed). */
export function useNews() {
  return useNewsFeed().news;
}
