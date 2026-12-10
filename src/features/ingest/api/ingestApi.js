/**
 * Capa de servicio para el módulo de ingesta OCR.
 *
 * Mutations y queries reales contra el gateway (puerto 3010).
 * Usa graphqlRequest para operaciones JSON estándar con auth via idToken.
 */
import { graphqlRequest } from "../../../lib/graphqlClient";
import { getIdToken } from "../../../lib/authToken";
import { API_URL } from "../../../lib/env";

/* ─── Documentos GraphQL ─────────────────────────────────────────────────── */

const UPLOAD_DOCUMENT = `mutation IngestionUpload($ingestionUploadInput: IngestionUploadInput!) {
  ingestionUpload(ingestionUploadInput: $ingestionUploadInput) {
    documentId status
  }
}`;

const DOCUMENT_FIELDS = `id status avStatus avSignature documentType originalFilename originalUrl additionalFileUrls ocrRawText extractedData errorMessage reviewedBy reviewNotes targetEntityId targetEntityLabel createdAt updatedAt`;

const GET_DOCUMENTS = `query IngestionDocuments($status: DocumentStatus, $documentType: DocumentType, $search: String, $page: Int, $limit: Int) {
  ingestionDocuments(status: $status, documentType: $documentType, search: $search, page: $page, limit: $limit) {
    items { ${DOCUMENT_FIELDS} }
    meta { total page limit totalPages hasNextPage hasPreviousPage }
  }
}`;

const GET_DOCUMENT = `query IngestionDocument($id: ID!) {
  ingestionDocument(id: $id) {
    ${DOCUMENT_FIELDS}
  }
}`;

const PROCESS_DOCUMENT = `mutation IngestionProcess($ingestionProcessInput: IngestionProcessInput!) {
  ingestionProcess(ingestionProcessInput: $ingestionProcessInput)
}`;

const REVIEW_DOCUMENT = `mutation IngestionReview($input: ReviewDocumentInput!) {
  ingestionReview(input: $input)
}`;

const RECLASSIFY_DOCUMENT = `mutation IngestionReclassify($input: ReclassifyDocumentInput!) {
  ingestionReclassify(input: $input)
}`;

const DELETE_DOCUMENT = `mutation DeleteIngestionDocument($id: ID!) {
  ingestionDocumentDelete(id: $id)
}`;

/* ─── Búsquedas por nombre (para resolución de referencias) ──────────────── */

const SEARCH_TEAMS = `query SearchTeams($name: String!) {
  teams(name: $name) { items { id name federationId countryCode isNationalTeam } meta { total } }
}`;

const SEARCH_PLAYERS = `query SearchPlayers($name: String!) {
  players(name: $name) { items { id firstName lastName nationality } meta { total } }
}`;

const SEARCH_REFEREES = `query SearchReferees($name: String!) {
  referees(name: $name) { items { id firstName lastName } meta { total } }
}`;

const SEARCH_STADIUMS = `query SearchStadiums($name: String!) {
  stadiums(name: $name) { items { id name } meta { total } }
}`;

const SEARCH_FEDERATIONS = `query SearchFederations($name: String!) {
  federations(name: $name) { items { id name country { id name isoCode } } meta { total } }
}`;

const SEARCH_COMPETITIONS = `query SearchCompetitions($name: String!) {
  competitions(name: $name) { items { id name } meta { total } }
}`;

/* ─── Mutations de creación de entidades ─────────────────────────────────── */

const CREATE_TEAM = `mutation TeamCreate($input: CreateTeamInput!) {
  teamCreate(input: $input) { id name }
}`;

const CREATE_PLAYER = `mutation PlayerCreate($input: CreatePlayerInput!) {
  playerCreate(input: $input) { id firstName lastName }
}`;

/* ─── Upload con base64 ───────────────────────────────────────────────────── */

/** Convierte un File a string base64 con data URI (data:mime;base64,...). */
function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

/**
 * Sube múltiples archivos (páginas) codificados en base64 al backend de ingesta.
 *
 * @param {File[]} files — archivos a subir (ordenados por nombre).
 * @param {string} documentType — tipo de documento (enum DocumentType).
 * @returns {Promise<object>} datos del documento creado.
 */
export async function uploadDocument(files, documentType) {
  /* Convertir todos los archivos a Data URI en paralelo. */
  const dataUris = await Promise.all(files.map(fileToBase64));

  /* Usar el nombre del primer archivo como filename principal. */
  const filename = files[0]?.name ?? "document";

  const headers = { "Content-Type": "application/json" };
  const token = getIdToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(API_URL, {
    method: "POST",
    headers,
    body: JSON.stringify({
      query: UPLOAD_DOCUMENT,
      variables: {
        ingestionUploadInput: {
          documentType,
          filename,
          files: dataUris,
        },
      },
    }),
  });

  if (!res.ok) {
    throw new Error(`Upload failed: HTTP ${res.status} ${res.statusText}`);
  }

  const payload = await res.json();

  if (payload.errors?.length) {
    const gqlError = payload.errors[0];
    const err = new Error(gqlError.message ?? "Error al subir documento");
    err.extensions = gqlError.extensions ?? null;
    throw err;
  }

  const result = payload.data.ingestionUpload;
  return {
    id: result.documentId,
    status: result.status,
    fileCount: dataUris.length,
  };
}

/* ─── Queries / Mutations estándar ───────────────────────────────────────── */

/** Lista todos los documentos de ingesta (opcionalmente filtrados por status). */
export async function fetchDocuments(filters = {}, page = 1, limit = 25) {
  const { status, documentType, search } = filters;
  const variables = {
    page,
    limit,
    ...(status ? { status } : {}),
    ...(documentType ? { documentType } : {}),
    ...(search?.trim() ? { search: search.trim() } : {}),
  };
  const data = await graphqlRequest(GET_DOCUMENTS, variables, { auth: true });
  return data.ingestionDocuments;
}

/** Obtiene un documento por ID. */
export async function fetchDocument(id) {
  const data = await graphqlRequest(GET_DOCUMENT, { id }, { auth: true });
  return data.ingestionDocument;
}

/** Dispara el procesamiento (OCR + LLM) de un documento ya subido. */
export async function processDocument(documentId) {
  const data = await graphqlRequest(
    PROCESS_DOCUMENT,
    { ingestionProcessInput: { documentId } },
    { auth: true },
  );
  return data.ingestionProcess; // boolean
}

/**
 * Envía la revisión (APPROVED / REJECTED) de un documento.
 * @param {object} args
 * @param {string} args.documentId
 * @param {"APPROVED"|"REJECTED"} args.decision
 * @param {string} [args.notes]
 * @param {object} [args.correctedData] — extractedData editado por el admin.
 * @param {object} [args.resolvedReferences] — mapa referencia → UUID.
 */
export async function reviewDocument({ documentId, decision, notes, correctedData, resolvedReferences }) {
  const input = { documentId, decision };
  if (notes) input.notes = notes;
  if (correctedData !== undefined) input.correctedData = correctedData;
  if (resolvedReferences !== undefined) input.resolvedReferences = resolvedReferences;

  const data = await graphqlRequest(REVIEW_DOCUMENT, { input }, { auth: true });
  return data.ingestionReview; // boolean
}

/** Cambia el tipo de un documento en REVIEW y relanza el LLM con el nuevo prompt. */
export async function reclassifyDocument(documentId, documentType) {
  const data = await graphqlRequest(
    RECLASSIFY_DOCUMENT,
    { input: { documentId, documentType } },
    { auth: true },
  );
  return data.ingestionReclassify; // boolean
}

/** Reabre un documento aprobado/rechazado para volver a revisarlo. */
export async function reopenDocument(id) {
  const data = await graphqlRequest(
    `mutation IngestionReopen($id: ID!) { ingestionReopen(id: $id) }`,
    { id },
    { auth: true },
  );
  return data.ingestionReopen; // boolean
}

/** Elimina un documento de ingesta y sus archivos asociados. */
export async function deleteDocument(id) {
  const data = await graphqlRequest(DELETE_DOCUMENT, { id }, { auth: true });
  return data.ingestionDocumentDelete; // boolean
}

/* ─── Búsquedas: devuelven { items, total } ──────────────────────────────── */

/** Busca equipos por nombre. */
export async function searchTeams(name) {
  if (!name?.trim()) return { items: [], total: 0 };
  const data = await graphqlRequest(SEARCH_TEAMS, { name }, { auth: true });
  return { items: data.teams?.items ?? [], total: data.teams?.meta?.total ?? 0 };
}

/** Busca jugadores por nombre (firstName OR lastName). */
export async function searchPlayers(name) {
  if (!name?.trim()) return { items: [], total: 0 };
  const data = await graphqlRequest(SEARCH_PLAYERS, { name }, { auth: true });
  return { items: data.players?.items ?? [], total: data.players?.meta?.total ?? 0 };
}

/** Busca árbitros por nombre. */
export async function searchReferees(name) {
  if (!name?.trim()) return { items: [], total: 0 };
  const data = await graphqlRequest(SEARCH_REFEREES, { name }, { auth: true });
  return { items: data.referees?.items ?? [], total: data.referees?.meta?.total ?? 0 };
}

/** Busca estadios por nombre. */
export async function searchStadiums(name) {
  if (!name?.trim()) return { items: [], total: 0 };
  const data = await graphqlRequest(SEARCH_STADIUMS, { name }, { auth: true });
  return { items: data.stadiums?.items ?? [], total: data.stadiums?.meta?.total ?? 0 };
}

/** Busca federaciones por nombre. */
export async function searchFederations(name) {
  if (!name?.trim()) return { items: [], total: 0 };
  const data = await graphqlRequest(SEARCH_FEDERATIONS, { name }, { auth: true });
  return { items: data.federations?.items ?? [], total: data.federations?.meta?.total ?? 0 };
}

/** Busca competiciones por nombre. */
export async function searchCompetitions(name) {
  if (!name?.trim()) return { items: [], total: 0 };
  const data = await graphqlRequest(SEARCH_COMPETITIONS, { name }, { auth: true });
  return { items: data.competitions?.items ?? [], total: data.competitions?.meta?.total ?? 0 };
}

/* ─── Creación de entidades ──────────────────────────────────────────────── */

/**
 * Crea un equipo. Requiere federationId (resolver la federación primero).
 * @param {{ name: string, federationId: string, isNationalTeam?: boolean, teamGender?: string }} input
 */
export async function createTeam(input) {
  const data = await graphqlRequest(CREATE_TEAM, { input }, { auth: true });
  return data.teamCreate; // { id, name }
}

/**
 * Crea un jugador.
 * @param {{ firstName, lastName, dateOfBirth, nationality, position, teamId?, shirtNumber?, heightCm?, weightKg?, preferredFoot? }} input
 */
export async function createPlayer(input) {
  /* dateOfBirth → ISO-8601 completo (el scalar DateTime rechaza "YYYY-MM-DD"). */
  const normalized = { ...input };
  if (typeof normalized.dateOfBirth === "string" && /^\d{4}-\d{2}-\d{2}$/.test(normalized.dateOfBirth)) {
    normalized.dateOfBirth = `${normalized.dateOfBirth}T00:00:00.000Z`;
  }
  const data = await graphqlRequest(CREATE_PLAYER, { input: normalized }, { auth: true });
  return data.playerCreate; // { id, firstName, lastName }
}
