/**
 * Acceso al recurso `news` (noticias de la redacción) de la API GraphQL.
 * Documentos GraphQL + funciones de request (sin React).
 *
 * Lectura pública (`news`, `newsItem`); las escrituras (`newsCreate`,
 * `newsUpdate`, `newsDelete`) requieren SUPER_ADMIN o MEDIA.
 * `newsUpdate` lleva el id DENTRO del input (como todos los *Update).
 */
import { graphqlRequest } from "../../../lib/graphqlClient";

/** Secciones de la web que acepta `category`. */
export const NEWS_CATEGORIES = ["GENERAL", "RESULTS", "TRANSFER_ZONE", "CUP", "CAF", "NATIONAL_TEAM", "STATISTICS"];
/** Estados de publicación que acepta `status`. */
export const NEWS_STATUSES = ["DRAFT", "PUBLISHED", "ARCHIVED"];
/** Tipos de entidad a los que se puede vincular una noticia. */
export const NEWS_ENTITY_TYPES = ["PLAYER", "TEAM", "MATCH", "COMPETITION"];

/* ─────────────── Documentos ─────────────── */

const NEWS_FIELDS = `
  id
  title
  slug
  summary
  body
  coverImageUrl
  category
  status
  relatedEntityType
  relatedEntityId
  authorUserId
  publishedAt
  createdAt
  updatedAt
`;

const NEWS_LIST_QUERY = `
  query NewsList($page: Int, $limit: Int, $name: String, $category: String, $status: String) {
    news(page: $page, limit: $limit, name: $name, category: $category, status: $status) {
      items { ${NEWS_FIELDS} }
      meta { total page limit totalPages hasNextPage hasPreviousPage }
    }
  }
`;

const NEWS_ITEM_QUERY = `
  query NewsItem($id: ID!) {
    newsItem(id: $id) { ${NEWS_FIELDS} }
  }
`;

const NEWS_CREATE = `
  mutation NewsCreate($input: CreateNewsInput!) {
    newsCreate(input: $input) { ${NEWS_FIELDS} }
  }
`;

const NEWS_UPDATE = `
  mutation NewsUpdate($input: UpdateNewsInput!) {
    newsUpdate(input: $input) { ${NEWS_FIELDS} }
  }
`;

const NEWS_DELETE = `
  mutation NewsDelete($id: ID!) {
    newsDelete(id: $id)
  }
`;

/* ─────────────── Requests ─────────────── */

/**
 * Lista paginada de noticias. `status` ("PUBLISHED"…), `category` y `name`
 * (búsqueda) son opcionales. Devuelve { items, meta }.
 */
export async function fetchNews({ page = 1, limit = 20, name, category, status, auth = false, signal } = {}) {
  const data = await graphqlRequest(NEWS_LIST_QUERY, { page, limit, name, category, status }, { auth, signal });
  return data.news;
}

/** Una noticia por id (null si no existe). */
export async function fetchNewsItem(id, { signal } = {}) {
  const data = await graphqlRequest(NEWS_ITEM_QUERY, { id }, { signal });
  return data.newsItem ?? null;
}

/** Crea una noticia (SUPER_ADMIN / MEDIA). */
export async function createNews(input) {
  const data = await graphqlRequest(NEWS_CREATE, { input }, { auth: true });
  return data.newsCreate;
}

/** Actualiza una noticia; `input` incluye el `id`. */
export async function updateNews({ id, ...changes }) {
  const data = await graphqlRequest(NEWS_UPDATE, { input: { id, ...changes } }, { auth: true });
  return data.newsUpdate;
}

/** Borra una noticia. Devuelve true si se borró. */
export async function deleteNews(id) {
  const data = await graphqlRequest(NEWS_DELETE, { id }, { auth: true });
  return data.newsDelete;
}
