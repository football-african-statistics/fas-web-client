import { useState, useRef } from "react";
import { useTranslation } from "react-i18next";
import { Card, CardBody, CardHead } from "../../../components/atoms/Card";
import Badge from "../../../components/atoms/Badge";
import { useUploadDocument, useProcessDocument } from "../hooks/useIngest";

const DOCUMENT_TYPES = [
  { value: "PLAYER_CV", label: "Player CV" },
  { value: "SQUAD_LIST", label: "Squad List" },
  { value: "MATCH_SHEET", label: "Match Sheet" },
  { value: "TRANSFER_DOC", label: "Transfer Document" },
  { value: "COACH_PROFILE", label: "Coach Profile" },
  { value: "REFEREE_PROFILE", label: "Referee Profile" },
];

const ACCEPTED_FILES = "image/*,.pdf,.xlsx,.xls";

/**
 * Componente de upload de documentos para ingesta OCR.
 * Permite seleccionar tipo de documento, arrastrar/seleccionar archivo,
 * y ejecutar upload + procesamiento en secuencia.
 */
const DocumentUpload = ({ onDocumentCreated }) => {
  const { t } = useTranslation();
  const fileRef = useRef(null);
  const [file, setFile] = useState(null);
  const [documentType, setDocumentType] = useState(DOCUMENT_TYPES[0].value);
  const [dragOver, setDragOver] = useState(false);

  const upload = useUploadDocument();
  const process = useProcessDocument();

  const isLoading = upload.isPending || process.isPending;

  const handleFile = (f) => {
    if (f) setFile(f);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    const dropped = e.dataTransfer?.files?.[0];
    handleFile(dropped);
  };

  const handleSubmit = async () => {
    if (!file) return;
    try {
      const doc = await upload.mutateAsync({ file, documentType });
      await process.mutateAsync(doc.id);
      onDocumentCreated?.(doc.id);
      setFile(null);
      if (fileRef.current) fileRef.current.value = "";
    } catch {
      /* errors are exposed via upload.error / process.error */
    }
  };

  const reset = () => {
    setFile(null);
    upload.reset();
    process.reset();
    if (fileRef.current) fileRef.current.value = "";
  };

  const error = upload.error || process.error;

  return (
    <Card>
      <CardHead title={t("ingest.upload", "Upload & Process Document")} />
      <CardBody>
        {/* Selector de tipo */}
        <div className="mb-3">
          <label className="block text-xs mb-1" style={{ color: "var(--text3)" }}>
            {t("ingest.documentType", "Document type")}
          </label>
          <select
            className="dash-input w-full"
            value={documentType}
            onChange={(e) => setDocumentType(e.target.value)}
            disabled={isLoading}
          >
            {DOCUMENT_TYPES.map((dt) => (
              <option key={dt.value} value={dt.value}>{dt.label}</option>
            ))}
          </select>
        </div>

        {/* Dropzone */}
        <div
          className={`border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition-colors ${
            dragOver ? "border-green-500 bg-green-500/5" : "border-gray-600"
          }`}
          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={handleDrop}
          onClick={() => fileRef.current?.click()}
          role="button"
          tabIndex={0}
          aria-label={t("ingest.dropzone", "Drop file here or click to select")}
          onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") fileRef.current?.click(); }}
        >
          <input
            ref={fileRef}
            type="file"
            accept={ACCEPTED_FILES}
            className="hidden"
            onChange={(e) => handleFile(e.target.files?.[0])}
            disabled={isLoading}
          />
          {file ? (
            <div>
              <span className="font-medium">{file.name}</span>
              <span className="ml-2 text-xs" style={{ color: "var(--text3)" }}>
                ({(file.size / 1024).toFixed(1)} KB)
              </span>
            </div>
          ) : (
            <p style={{ color: "var(--text3)", fontSize: 13 }}>
              {t("ingest.dropHint", "Drag & drop file here, or click to browse")}
              <br />
              <span className="text-xs">JPG, PNG, PDF, XLSX, XLS</span>
            </p>
          )}
        </div>

        {/* Error */}
        {error && (
          <div className="mt-3 p-3 rounded-md" style={{ background: "rgba(230,57,70,.1)", border: "1px solid rgba(230,57,70,.3)" }}>
            <span style={{ color: "var(--red)", fontSize: 12 }}>⚠ {error.message}</span>
          </div>
        )}

        {/* Actions */}
        <div className="flex gap-2 mt-4">
          <button
            type="button"
            className="dash-btn dash-btn-g"
            disabled={!file || isLoading}
            onClick={handleSubmit}
          >
            {isLoading ? t("ingest.processing", "Processing…") : t("ingest.uploadBtn", "Upload & Process")}
          </button>
          {file && (
            <button type="button" className="dash-btn dash-btn-o" onClick={reset} disabled={isLoading}>
              {t("common.cancel", "Cancel")}
            </button>
          )}
        </div>

        {/* Status feedback */}
        {upload.isSuccess && process.isSuccess && (
          <div className="mt-3">
            <Badge variant="green">{t("ingest.submitted", "Submitted for processing")}</Badge>
          </div>
        )}
      </CardBody>
    </Card>
  );
};

export default DocumentUpload;
