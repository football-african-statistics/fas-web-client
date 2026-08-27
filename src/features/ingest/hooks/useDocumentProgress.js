/**
 * Hook de subscription para el progreso en tiempo real de un documento.
 *
 * Combina un fetch inicial (para tener el status actual al cargar/recargar)
 * con la subscription WebSocket para updates en vivo.
 * Mantiene un "high watermark": solo avanza, nunca retrocede.
 */
import { useState, useEffect, useRef, useCallback } from "react";
import { useSubscription } from "../../../lib/wsClient";
import { fetchDocument } from "../api/ingestApi";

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

/** Orden para determinar si un status es más avanzado que otro. */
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
  const fetchedRef = useRef(null);

  /** Solo actualiza si el nuevo status es más avanzado (o terminal). */
  const updateProgress = useCallback((newData) => {
    if (!newData) return;
    setProgress((prev) => {
      if (!prev) return newData;
      const prevOrder = STATUS_ORDER[prev.status] ?? 0;
      const newOrder = STATUS_ORDER[newData.status] ?? 0;
      /* Terminal states (FAILED, POOR_QUALITY) siempre ganan. */
      if (newOrder >= 99) return newData;
      /* Solo avanzar, nunca retroceder. */
      return newOrder >= prevOrder ? newData : prev;
    });
  }, []);

  /* Fetch inicial para tener el status al cargar/recargar. */
  useEffect(() => {
    if (!documentId || fetchedRef.current === documentId) return;
    fetchedRef.current = documentId;
    setProgress(null);
    fetchDocument(documentId)
      .then((doc) => {
        if (doc) updateProgress(doc);
      })
      .catch(() => { /* la subscription se encargará */ });
  }, [documentId, updateProgress]);

  const { data, error, isConnected } = useSubscription(
    INGESTION_PROGRESS,
    { documentId },
    { enabled: !!documentId },
  );

  /* Cada vez que la subscription emite, intentamos avanzar. */
  useEffect(() => {
    if (data?.ingestionDocumentProgress) {
      updateProgress(data.ingestionDocumentProgress);
    }
  }, [data, updateProgress]);

  return {
    progress,
    error,
    isConnected,
  };
}
