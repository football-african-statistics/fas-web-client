import { useState, useCallback } from "react";
import { useTranslation } from "react-i18next";
import DocumentUpload from "../components/DocumentUpload";
import DocumentList from "../components/DocumentList";
import ProgressTracker from "../components/ProgressTracker";
import ReviewPanel from "../components/ReviewPanel";
import { fetchDocument } from "../api/ingestApi";

/**
 * Página contenedora del módulo de ingesta OCR.
 *
 * Layout:
 *  - DocumentUpload (arriba)
 *  - DocumentList (tabla de documentos)
 *  - Panel contextual: ProgressTracker o ReviewPanel según status del doc seleccionado
 */
const IngestPage = () => {
  const { t } = useTranslation();
  const [selectedDoc, setSelectedDoc] = useState(null);

  const PROCESSING_STATES = ["UPLOADED", "PROCESSING", "EXTRACTED", "LLM_PROCESSING"];

  const handleDocumentCreated = useCallback((docId) => {
    /* Seleccionamos el doc recién creado para mostrar el tracker */
    setSelectedDoc({ id: docId, status: "PROCESSING" });
  }, []);

  const handleSelect = useCallback((doc) => {
    setSelectedDoc(doc);
  }, []);

  const handleReviewComplete = useCallback(() => {
    setSelectedDoc(null);
  }, []);

  /**
   * El ProgressTracker reporta cambios de status en vivo. Cuando el doc llega a
   * un estado terminal (REVIEW / APPROVED / REJECTED / POOR_QUALITY), recargamos
   * el documento completo (con extractedData) para poder abrir el ReviewPanel.
   */
  const handleStatusChange = useCallback(async (status) => {
    if (!["REVIEW", "APPROVED", "REJECTED", "POOR_QUALITY"].includes(status)) return;
    setSelectedDoc((prev) => {
      if (!prev?.id) return prev;
      /* Refetch en segundo plano para traer extractedData completo. */
      fetchDocument(prev.id)
        .then((fresh) => { if (fresh) setSelectedDoc(fresh); })
        .catch(() => { /* el usuario puede refrescar manualmente */ });
      /* Actualización optimista del status mientras llega el refetch. */
      return { ...prev, status };
    });
  }, []);

  const showTracker = selectedDoc && PROCESSING_STATES.includes(selectedDoc.status);
  const showReview = selectedDoc && selectedDoc.status === "REVIEW";

  return (
    <div className="flex flex-col gap-5">
      <h1 className="text-xl font-bold" style={{ color: "var(--text1)" }}>
        {t("ingest.title", "Document Ingestion (OCR)")}
      </h1>

      {/* Upload */}
      <DocumentUpload onDocumentCreated={handleDocumentCreated} />

      {/* Panel contextual */}
      {showTracker && <ProgressTracker documentId={selectedDoc.id} onStatusChange={handleStatusChange} />}
      {showReview && <ReviewPanel document={selectedDoc} onComplete={handleReviewComplete} />}

      {/* Lista de documentos */}
      <DocumentList onSelect={handleSelect} selectedId={selectedDoc?.id} />
    </div>
  );
};

export default IngestPage;
