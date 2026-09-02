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

/**
 * La subscription de progreso emite strings más granulares que el enum
 * canónico DocumentStatus (query). Los normalizamos al enum para que la UI
 * (ProgressTracker, ReviewPanel) trabaje con un solo vocabulario.
 */
const STATUS_ALIASES = {
  OCR_SUBMITTED: "PROCESSING",
  OCR_COMPLETED: "EXTRACTED",
  READY_FOR_REVIEW: "REVIEW",
  FAILED: "POOR_QUALITY", // trato genérico de fallo terminal
};

const normalizeStatus = (status) => STATUS_ALIASES[status] ?? status;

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
};

/**
 * @param {string|null} documentId
 * @returns {{ progress: object|null, error: Error|null, isConnected: boolean }}
 */
export function useDocumentProgress(documentId) {
  const [progress, setProgress] = useState(null);
  const fetchedRef = useRef(null);

  /** Solo actualiza si el nuevo status es más avanzado (o terminal). */
  const updateProgress = useCallback((raw) => {
    if (!raw) return;
    /* Normaliza el status entrante al enum canónico. */
    const newData = { ...raw, status: normalizeStatus(raw.status) };
    setProgress((prev) => {
      if (!prev) return newData;
      const prevOrder = STATUS_ORDER[prev.status] ?? 0;
      const newOrder = STATUS_ORDER[newData.status] ?? 0;
      /* Terminal states (POOR_QUALITY) siempre ganan. */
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

  /* La subscription entrega updates por callback; avanzamos el high watermark. */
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

  return {
    progress,
    error,
    isConnected,
  };
}
