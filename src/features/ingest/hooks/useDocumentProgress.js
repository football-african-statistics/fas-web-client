/**
 * Hook de subscription para el progreso en tiempo real de un documento.
 *
 * Se activa solo cuando documentId no es null/undefined, y se limpia
 * automáticamente al desmontar o cambiar de documento.
 */
import { useSubscription } from "../../../lib/wsClient";

const INGESTION_PROGRESS = `subscription IngestionProgress($documentId: ID!) {
  ingestionDocumentProgress(documentId: $documentId) {
    documentId
    documentType
    status
    message
    error
    ocrRawText
    extractedData
    updatedAt
  }
}`;

/**
 * @param {string|null} documentId
 * @returns {{ progress: object|null, error: Error|null, isConnected: boolean }}
 */
export function useDocumentProgress(documentId) {
  const { data, error, isConnected } = useSubscription(
    INGESTION_PROGRESS,
    { documentId },
    { enabled: !!documentId },
  );

  return {
    progress: data?.ingestionDocumentProgress ?? null,
    error,
    isConnected,
  };
}
