/**
 * Hooks de TanStack Query para el módulo de ingesta OCR.
 */
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  uploadDocument,
  fetchDocuments,
  fetchDocument,
  processDocument,
  reviewDocument,
  reclassifyDocument,
  reopenDocument,
  deleteDocument,
} from "../api/ingestApi";

const DOCUMENTS_KEY = ["ingest", "documents"];

/** Estados en los que el pipeline OCR aún puede avanzar. */
const NON_TERMINAL_STATUSES = [
  "UPLOADED",
  "PROCESSING",
  "EXTRACTED",
  "LLM_PROCESSING",
];

/** Respaldo si se pierde un evento WebSocket: sondear mientras procesa. */
const PROGRESS_POLL_MS = 3000;

/**
 * Lista los documentos de ingesta. Revalida cada 30 s.
 * @param {string} [status] — filtro opcional por DocumentStatus enum.
 */
export function useDocuments(filters = {}, page = 1, limit = 25) {
  const { status, documentType, search } = filters;
  return useQuery({
    queryKey: [...DOCUMENTS_KEY, status ?? "all", documentType ?? "all", search ?? "", page, limit],
    queryFn: () => fetchDocuments(filters, page, limit),
    staleTime: 30_000,
    /* Respaldo del WebSocket: mientras haya documentos en curso, refrescar la
       lista para que el badge de AV/estado no se quede congelado. */
    refetchInterval: (query) =>
      Array.isArray(query.state.data?.items) &&
      query.state.data.items.some((doc) => NON_TERMINAL_STATUSES.includes(doc.status))
        ? PROGRESS_POLL_MS
        : false,
  });
}

/**
 * Obtiene un documento individual SIEMPRE fresco.
 *
 * Las imageUrls de extractedData son presigned URLs efímeras (~1h) que el
 * backend genera al vuelo en cada consulta. Por eso este query usa staleTime:0
 * y refetchOnMount para no servir URLs viejas/expiradas cacheadas.
 *
 * @param {string|null} id
 */
export function useDocument(id) {
  return useQuery({
    queryKey: ["ingest", "document", id],
    queryFn: () => fetchDocument(id),
    enabled: !!id,
    staleTime: 0,
    gcTime: 0,
    refetchOnMount: "always",
    /* El WebSocket empuja cada transición, pero si la conexión se cae o se
       pierde un evento la UI se quedaría en "Uploaded". Sondeamos cada 3 s
       mientras el documento no esté en un estado terminal y paramos solos. */
    refetchInterval: (query) =>
      NON_TERMINAL_STATUSES.includes(query.state.data?.status) ? PROGRESS_POLL_MS : false,
  });
}

/**
 * Mutation para subir un documento (multipart).
 * Invalida la lista al completarse.
 */
export function useUploadDocument() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ files, documentType }) => uploadDocument(files, documentType),
    onSuccess: () => qc.invalidateQueries({ queryKey: DOCUMENTS_KEY }),
  });
}

/**
 * Mutation para iniciar el procesamiento de un documento.
 */
export function useProcessDocument() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (documentId) => processDocument(documentId),
    onSuccess: (_ok, documentId) => {
      qc.invalidateQueries({ queryKey: DOCUMENTS_KEY });
      qc.invalidateQueries({ queryKey: ["ingest", "document", documentId] });
      qc.setQueryData(["ingest", "document", documentId], (doc) =>
        doc ? { ...doc, status: "UPLOADED", errorMessage: null } : doc,
      );
    },
  });
}

/**
 * Mutation para revisar (aprobar/rechazar) un documento procesado.
 */
export function useReviewDocument() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input) => reviewDocument(input),
    onSuccess: () => qc.invalidateQueries({ queryKey: DOCUMENTS_KEY }),
  });
}

/** Mutation para cambiar el tipo en REVIEW y re-extraer con el nuevo prompt. */
export function useReclassifyDocument() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ documentId, documentType }) => reclassifyDocument(documentId, documentType),
    onSuccess: (_ok, vars) => {
      qc.invalidateQueries({ queryKey: DOCUMENTS_KEY });
      qc.invalidateQueries({ queryKey: ["ingest", "document", vars.documentId] });
    },
  });
}

/**
 * Mutation para eliminar un documento de ingesta.
 *
 * Al completarse invalida la lista y ELIMINA del caché el query del documento
 * individual, para que un panel de revisión abierto deje de mostrar el doc
 * borrado (si no, seguiría sirviendo los datos cacheados).
 */
/** Reabre un documento aprobado/rechazado para corregirlo. */
export function useReopenDocument() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id) => reopenDocument(id),
    onSuccess: (_ok, id) => {
      qc.invalidateQueries({ queryKey: DOCUMENTS_KEY });
      qc.removeQueries({ queryKey: ["ingest", "document", id] });
    },
  });
}

export function useDeleteDocument() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id) => deleteDocument(id),
    onSuccess: (_ok, id) => {
      qc.invalidateQueries({ queryKey: DOCUMENTS_KEY });
      qc.removeQueries({ queryKey: ["ingest", "document", id] });
    },
  });
}
