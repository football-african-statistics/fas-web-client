/**
 * Acceso al dominio FASCAST (fascast-service, federado en el gateway).
 *
 * Lectura pública (`fascastPodcasts`, `fascastEpisodes`, `fascastEpisode`,
 * `fascastEpisodeByNumber`). Las escrituras y la subida de archivos requieren
 * idToken con rol SUPER_ADMIN o MEDIA.
 *
 * Subida de audio/vídeo/portada (3 pasos, como el resto de media):
 *   1. fascastRequestUpload -> URL presigned de S3.
 *   2. PUT directo del navegador a S3 (con progreso).
 *   3. fascastEpisodeCreate/Update guardando la `key` devuelta.
 */
import { graphqlRequest } from "../../../lib/graphqlClient";
import { putToS3 } from "../../media/api/mediaApi";

export const EPISODE_FORMATS = [
  "NEWS_ROUNDUP",
  "ANALYSIS",
  "INTERVIEW",
  "PREVIEW",
  "DEBATE",
  "SPECIAL",
];

export const EPISODE_CATEGORIES = [
  "GENERAL",
  "CAF",
  "NATIONAL_TEAMS",
  "CLUB_FOOTBALL",
  "TRANSFERS",
  "WOMEN",
  "YOUTH",
  "STATISTICS",
];

export const EPISODE_LANGUAGES = ["ES", "EN", "FR", "PT", "AR"];
export const EPISODE_STATUSES = ["DRAFT", "PUBLISHED", "ARCHIVED"];

const EPISODE_FIELDS = `
  id
  podcastId
  number
  title
  description
  format
  category
  language
  season
  durationSeconds
  status
  relatedEntityType
  relatedEntityId
  audioUrl
  videoUrl
  coverUrl
  publishedAt
  createdAt
  updatedAt
`;

const PODCAST_FIELDS = `
  id
  title
  slug
  description
  language
  status
  coverUrl
  publishedAt
  createdAt
  updatedAt
`;

const PODCASTS_QUERY = `
  query FascastPodcasts($language: FascastLanguage) {
    fascastPodcasts(language: $language) {
      items { ${PODCAST_FIELDS} }
      meta { total page limit totalPages hasNextPage hasPreviousPage }
    }
  }
`;

const ADMIN_PODCASTS_QUERY = `
  query FascastAdminPodcasts($status: FascastStatus, $language: FascastLanguage) {
    fascastAdminPodcasts(status: $status, language: $language) {
      items { ${PODCAST_FIELDS} }
      meta { total page limit totalPages hasNextPage hasPreviousPage }
    }
  }
`;

const PODCAST_CREATE = `
  mutation FascastPodcastCreate($input: CreatePodcastInput!) {
    fascastPodcastCreate(input: $input) { ${PODCAST_FIELDS} }
  }
`;

const PODCAST_UPDATE = `
  mutation FascastPodcastUpdate($input: UpdatePodcastInput!) {
    fascastPodcastUpdate(input: $input) { ${PODCAST_FIELDS} }
  }
`;

const PODCAST_DELETE = `
  mutation FascastPodcastDelete($id: ID!) { fascastPodcastDelete(id: $id) }
`;

const ADMIN_EPISODES_QUERY = `
  query FascastAdminEpisodes($page: Int, $limit: Int, $status: FascastStatus, $podcastId: ID, $season: String, $category: FascastEpisodeCategory, $format: FascastEpisodeFormat, $language: FascastLanguage, $search: String) {
    fascastAdminEpisodes(page: $page, limit: $limit, status: $status, podcastId: $podcastId, season: $season, category: $category, format: $format, language: $language, search: $search) {
      items { ${EPISODE_FIELDS} }
      meta { total page limit totalPages hasNextPage hasPreviousPage }
    }
  }
`;

const EPISODES_QUERY = `
  query FascastEpisodes($page: Int, $limit: Int, $season: String, $category: FascastEpisodeCategory, $format: FascastEpisodeFormat, $language: FascastLanguage, $search: String) {
    fascastEpisodes(page: $page, limit: $limit, season: $season, category: $category, format: $format, language: $language, search: $search) {
      items { ${EPISODE_FIELDS} }
      meta { total page limit totalPages hasNextPage hasPreviousPage }
    }
  }
`;

const EPISODE_CREATE = `
  mutation FascastEpisodeCreate($input: CreateEpisodeInput!) {
    fascastEpisodeCreate(input: $input) { ${EPISODE_FIELDS} }
  }
`;

const EPISODE_UPDATE = `
  mutation FascastEpisodeUpdate($input: UpdateEpisodeInput!) {
    fascastEpisodeUpdate(input: $input) { ${EPISODE_FIELDS} }
  }
`;

const EPISODE_DELETE = `
  mutation FascastEpisodeDelete($id: ID!) { fascastEpisodeDelete(id: $id) }
`;

const REQUEST_UPLOAD = `
  mutation FascastRequestUpload($input: RequestFascastUploadInput!) {
    fascastRequestUpload(input: $input) { uploadUrl key expiresIn }
  }
`;

/** Pódcast publicados (o todos si `status` es undefined, para admin). */
export async function fetchPodcasts({
  status,
  language,
  auth = false,
  signal,
} = {}) {
  const doc = auth ? ADMIN_PODCASTS_QUERY : PODCASTS_QUERY;
  const data = await graphqlRequest(
    doc,
    { status, language },
    { auth, signal },
  );
  return auth ? data.fascastAdminPodcasts : data.fascastPodcasts;
}

export async function createPodcast(input) {
  const data = await graphqlRequest(PODCAST_CREATE, { input }, { auth: true });
  return data.fascastPodcastCreate;
}

export async function updatePodcast({ id, ...changes }) {
  const data = await graphqlRequest(
    PODCAST_UPDATE,
    { input: { id, ...changes } },
    { auth: true },
  );
  return data.fascastPodcastUpdate;
}

export async function deletePodcast(id) {
  const data = await graphqlRequest(PODCAST_DELETE, { id }, { auth: true });
  return data.fascastPodcastDelete;
}

/** Episodios paginados con filtros (estado, pódcast, temporada, categoría, formato, idioma, búsqueda). */
export async function fetchEpisodes(params = {}) {
  const { auth = false, signal, ...filters } = params;
  if (!auth) delete filters.podcastId; // la API pública no expone este filtro
  const doc = auth ? ADMIN_EPISODES_QUERY : EPISODES_QUERY;
  const data = await graphqlRequest(doc, filters, { auth, signal });
  return auth ? data.fascastAdminEpisodes : data.fascastEpisodes;
}

export async function createEpisode(input) {
  const data = await graphqlRequest(EPISODE_CREATE, { input }, { auth: true });
  return data.fascastEpisodeCreate;
}

export async function updateEpisode({ id, ...changes }) {
  const data = await graphqlRequest(
    EPISODE_UPDATE,
    { input: { id, ...changes } },
    { auth: true },
  );
  return data.fascastEpisodeUpdate;
}

export async function deleteEpisode(id) {
  const data = await graphqlRequest(EPISODE_DELETE, { id }, { auth: true });
  return data.fascastEpisodeDelete;
}

/**
 * Sube un archivo (AUDIO | VIDEO | COVER) para un pódcast/episodio y devuelve
 * la key S3. El llamante decide si la guarda con create/update.
 * @param {{kind:string, ownerId:string, file:File}} params
 * @param {(pct:number)=>void} [onProgress]
 */
export async function uploadFascastFile({ kind, ownerId, file }, onProgress) {
  const data = await graphqlRequest(
    REQUEST_UPLOAD,
    {
      input: {
        kind,
        ownerId,
        filename: file.name,
        contentType: file.type || "application/octet-stream",
      },
    },
    { auth: true },
  );
  const { uploadUrl, key } = data.fascastRequestUpload;
  await putToS3(uploadUrl, file, onProgress);
  return key;
}
