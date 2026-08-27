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

const GET_DOCUMENTS = `query IngestionDocuments($status: DocumentStatus) {
  ingestionDocuments(status: $status) {
    id status documentType originalFilename ocrRawText extractedData errorMessage reviewedBy reviewNotes createdAt updatedAt
  }
}`;

const GET_DOCUMENT = `query IngestionDocument($id: ID!) {
  ingestionDocument(id: $id) {
    id status documentType originalFilename ocrRawText extractedData errorMessage reviewedBy reviewNotes createdAt updatedAt
  }
}`;

const PROCESS_DOCUMENT = `mutation IngestionProcess($ingestionProcessInput: IngestionProcessInput!) {
  ingestionProcess(ingestionProcessInput: $ingestionProcessInput)
}`;

const REVIEW_DOCUMENT = `mutation IngestionReview($input: ReviewDocumentInput!) {
  ingestionReview(input: $input)
}`;

const DELETE_DOCUMENT = `mutation DeleteIngestionDocument($id: ID!) {
  ingestionDocumentDelete(id: $id)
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
export async function fetchDocuments(status) {
  const variables = status ? { status } : {};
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

/** Envía la revisión (APPROVED / REJECTED) de un documento. */
export async function reviewDocument({ documentId, decision, notes }) {
  const data = await graphqlRequest(
    REVIEW_DOCUMENT,
    { input: { documentId, decision, notes } },
    { auth: true },
  );
  return data.ingestionReview; // boolean
}

/** Elimina un documento de ingesta y sus archivos asociados. */
export async function deleteDocument(id) {
  const data = await graphqlRequest(DELETE_DOCUMENT, { id }, { auth: true });
  return data.ingestionDocumentDelete; // boolean
}
