/**
 * Hook de subscription para el progreso en tiempo real de un documento.
 *
 * Combina el estado fresco de la query `useDocument` con la subscription
 * WebSocket. El WebSocket sólo avanza estados; el documento leído de la API es
 * autoritativo y permite reflejar un reencolado (FAILED → UPLOADED).
 */
import { useState, useMemo, useCallback } from "react";
import { useSubscription } from "../../../lib/wsClient";
import { useDocument } from "./useIngest";
import { normalizeIngestStatus } from "../utils/coldStart";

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

const STATUS_ORDER = {
  UPLOADED: 0,
  PROCESSING: 1,
  EXTRACTED: 2,
  LLM_PROCESSING: 3,
  REVIEW: 4,
  APPROVED: 5,
  REJECTED: 5,
  POOR_QUALITY: 99,
  FAILED: 99,
};

/**
 * @param {string|null} documentId
 * @returns {{ progress: object|null, error: Error|null, isConnected: boolean }}
 */
export function useDocumentProgress(documentId) {
  const [progress, setProgress] = useState(null);
  const { data: freshDocument } = useDocument(documentId);

  const updateProgress = useCallback((raw) => {
    if (!raw) return;
    const newData = { ...raw, status: normalizeIngestStatus(raw.status) };
    setProgress((prev) => {
      if (!prev) return newData;
      const prevOrder = STATUS_ORDER[prev.status] ?? 0;
      const newOrder = STATUS_ORDER[newData.status] ?? 0;
      if (newOrder >= 99) return newData;
      return newOrder >= prevOrder ? newData : prev;
    });
  }, []);

  const handleNext = useCallback((data) => {
    if (data?.ingestionDocumentProgress) {
      updateProgress(data.ingestionDocumentProgress);
    }
  }, [updateProgress]);

  const { error, isConnected } = useSubscription(
    INGESTION_PROGRESS,
    { documentId },
    { enabled: !!documentId, onNext: handleNext },
  );

  /* La API leída por useDocument es la referencia para detectar un reencolado:
   * si el documento dejó de estar en un estado terminal, ese dato fresco gana
   * al último evento WebSocket (que pudo ser FAILED). */
  const current = useMemo(() => {
    const fresh = freshDocument
      ? { ...freshDocument, status: normalizeIngestStatus(freshDocument.status) }
      : null;
    if (!progress) return fresh;
    // Never show state from a previously opened document, even while the new
    // query is still loading.
    const progressId = progress.documentId ?? progress.id;
    if (progressId && progressId !== documentId) return fresh;
    if (!fresh) return progress;
    const progressTerminal = (STATUS_ORDER[progress.status] ?? 0) >= 99;
    const freshTerminal = (STATUS_ORDER[fresh.status] ?? 0) >= 99;
    if (progressTerminal && !freshTerminal) return fresh;
    return progress;
  }, [documentId, freshDocument, progress]);

  return {
    progress: current,
    error,
    isConnected,
  };
}
