import { useState, useCallback, useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { useQueryClient } from "@tanstack/react-query";
import DocumentUpload from "../components/DocumentUpload";
import DocumentList from "../components/DocumentList";
import DocumentTypeHelp from "../components/DocumentTypeHelp";
import ProgressTracker from "../components/ProgressTracker";
import ReviewPanel from "../components/ReviewPanel";
import { useDocument } from "../hooks/useIngest";

/**
 * Página contenedora del módulo de ingesta OCR.
 *
 * Layout:
 *  - DocumentUpload (arriba)
 *  - DocumentList (tabla de documentos)
 *  - Panel contextual: ProgressTracker o ReviewPanel según status del doc seleccionado
 */
const PROCESSING_STATES = [
  "UPLOADED",
  "PROCESSING",
  "EXTRACTED",
  "LLM_PROCESSING",
  "FAILED",
];

const IngestPage = () => {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  /* Guardamos solo id + status; el documento completo (con imageUrls frescas)
     lo trae useDocument con staleTime:0. */
  const [selected, setSelected] = useState(null); // { id, status } | null
  const [showHelp, setShowHelp] = useState(false);
  const [preferredType, setPreferredType] = useState("");
  const panelRef = useRef(null);

  /* Consulta fresca del doc seleccionado — presigned URLs siempre vigentes. */
  const { data: freshDoc } = useDocument(selected?.id ?? null);

  /* El status efectivo: el del doc fresco si llegó, si no el optimista. */
  const effectiveStatus = freshDoc?.status ?? selected?.status ?? null;

  const handleDocumentCreated = useCallback((docId) => {
    setSelected({ id: docId, status: "PROCESSING" });
  }, []);

  const handleSelect = useCallback((doc) => {
    setSelected({ id: doc.id, status: doc.status });
  }, []);

  const handleReviewComplete = useCallback(() => {
    setSelected(null);
  }, []);

  /* Si se borra el documento que está abierto, cerramos el panel contextual
     para que no siga mostrando datos ya inexistentes. */
  const handleDeleted = useCallback((id) => {
    setSelected((prev) => (prev?.id === id ? null : prev));
  }, []);

  /**
   * El ProgressTracker reporta cambios de status en vivo. Al llegar a un estado
   * terminal, invalidamos el query del documento para que useDocument traiga el
   * extractedData con presigned URLs frescas.
   */
  const handleStatusChange = useCallback(
    (status) => {
      setSelected((prev) => (prev ? { ...prev, status } : prev));
      // La lista refleja el estado en vivo: el backend auto-procesa el documento
      // en cuanto el antivirus lo marca CLEAN y empuja cada transición por
      // WebSocket, así que invalidamos la lista para refrescar el badge sin que
      // el usuario recargue.
      queryClient.invalidateQueries({ queryKey: ["ingest", "documents"] });
      if (["REVIEW", "APPROVED", "REJECTED", "POOR_QUALITY"].includes(status)) {
        setSelected((prev) => {
          if (prev?.id) {
            queryClient.invalidateQueries({
              queryKey: ["ingest", "document", prev.id],
            });
          }
          return prev;
        });
      }
    },
    [queryClient],
  );

  const showTracker = selected && PROCESSING_STATES.includes(effectiveStatus);
  const showReview = effectiveStatus === "REVIEW" && freshDoc;

  /* Al abrir un documento, bajamos al panel contextual (tabla primero). */
  useEffect(() => {
    if (selected?.id && (showTracker || showReview)) {
      panelRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [selected?.id, showTracker, showReview]);

  const handleUseTemplate = (type) => {
    setPreferredType(type);
    setShowHelp(false);
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-bold" style={{ color: "var(--text1)" }}>
          {t("ingest.title", "Document Ingestion (OCR)")}
        </h1>
        <button
          type="button"
          className="dash-btn dash-btn-o text-sm"
          aria-expanded={showHelp}
          onClick={() => setShowHelp((value) => !value)}
        >
          {showHelp
            ? t("ingest.help.hide", "Hide template guide")
            : t("ingest.help.show", "Which template should I use?")}
        </button>
      </div>

      {/* Help guide */}
      {showHelp && (
        <DocumentTypeHelp
          activeType={preferredType}
          onSelectType={handleUseTemplate}
          onClose={() => setShowHelp(false)}
        />
      )}

      {/* Upload */}
      <DocumentUpload
        onDocumentCreated={handleDocumentCreated}
        preferredType={preferredType}
      />

      {/* Lista de documentos (primero, para que no quede desplazada) */}
      <DocumentList
        onSelect={handleSelect}
        selectedId={selected?.id}
        onDeleted={handleDeleted}
      />

      {/* Panel contextual */}
      <div ref={panelRef}>
        {showTracker && (
          <ProgressTracker
            documentId={selected.id}
            onStatusChange={handleStatusChange}
          />
        )}
        {showReview && (
          <ReviewPanel
            key={freshDoc.id}
            document={freshDoc}
            onComplete={handleReviewComplete}
          />
        )}
      </div>
    </div>
  );
};

export default IngestPage;
