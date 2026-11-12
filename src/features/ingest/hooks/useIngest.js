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
  deleteDocument,
} from "../api/ingestApi";

const DOCUMENTS_KEY = ["ingest", "documents"];

/**
 * Lista los documentos de ingesta. Revalida cada 30 s.
 * @param {string} [status] — filtro opcional por DocumentStatus enum.
 */
export function useDocuments(status) {
  return useQuery({
    queryKey: status ? [...DOCUMENTS_KEY, status] : DOCUMENTS_KEY,
    queryFn: () => fetchDocuments(status),
    staleTime: 30_000,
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
    onSuccess: () => qc.invalidateQueries({ queryKey: DOCUMENTS_KEY }),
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

/**
 * Mutation para eliminar un documento de ingesta.
 *
 * Al completarse invalida la lista y ELIMINA del caché el query del documento
 * individual, para que un panel de revisión abierto deje de mostrar el doc
 * borrado (si no, seguiría sirviendo los datos cacheados).
 */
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
