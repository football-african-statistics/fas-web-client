import { useState, useRef, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Card, CardBody, CardHead } from "../../../components/atoms/Card";
import Badge from "../../../components/atoms/Badge";
import { useUploadDocument, useProcessDocument } from "../hooks/useIngest";

const DOCUMENT_TYPES = [
  { value: "COACH_PROFILE", label: "Coach Profile" },
  { value: "MATCH_SHEET", label: "Match Sheet" },
  { value: "PLAYER_CV", label: "Player CV" },
  { value: "REFEREE_APPOINTMENT", label: "Referee Appointment" },
  { value: "REFEREE_EVALUATION", label: "Referee Evaluation" },
  { value: "REFEREE_LIST", label: "Referee List" },
  { value: "REFEREE_PROFILE", label: "Referee Profile" },
  { value: "SQUAD_LIST", label: "Squad List" },
  { value: "TRANSFER_DOC", label: "Transfer Document" },
];

const ACCEPTED_FILES = "image/*,.pdf,.xlsx,.xls";
const MAX_FILES = 10;
const MAX_TOTAL_SIZE = 10 * 1024 * 1024; // 10 MB

/**
 * Componente de upload multi-archivo para ingesta OCR.
 * Permite seleccionar múltiples páginas/imágenes de un mismo documento.
 */
const DocumentUpload = ({ onDocumentCreated }) => {
  const { t } = useTranslation();
  const fileRef = useRef(null);
  const [files, setFiles] = useState([]);
  const [documentType, setDocumentType] = useState("");
  const [typeError, setTypeError] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [uploadResult, setUploadResult] = useState(null);

  const upload = useUploadDocument();
  const process = useProcessDocument();

  const isLoading = upload.isPending || process.isPending;

  /* Tamaño total y validación. */
  const totalSize = useMemo(() => files.reduce((sum, f) => sum + f.size, 0), [files]);
  const tooManyFiles = files.length > MAX_FILES;
  const tooLarge = totalSize > MAX_TOTAL_SIZE;
  const hasValidationError = tooManyFiles || tooLarge;

  /** Agrega archivos evitando duplicados por nombre. */
  const addFiles = (newFiles) => {
    setFiles((prev) => {
      const existing = new Set(prev.map((f) => f.name));
      const unique = [...newFiles].filter((f) => !existing.has(f.name));
      const merged = [...prev, ...unique].sort((a, b) => a.name.localeCompare(b.name));
      return merged;
    });
    setUploadResult(null);
    upload.reset();
    process.reset();
  };

  const removeFile = (name) => {
    setFiles((prev) => prev.filter((f) => f.name !== name));
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    if (e.dataTransfer?.files?.length) {
      addFiles(Array.from(e.dataTransfer.files));
    }
  };

  const handleInputChange = (e) => {
    if (e.target.files?.length) {
      addFiles(Array.from(e.target.files));
      e.target.value = "";
    }
  };

  const handleSubmit = async () => {
    if (files.length === 0 || hasValidationError) return;
    if (!documentType) {
      setTypeError(true);
      return;
    }
    try {
      const doc = await upload.mutateAsync({ files, documentType });
      setUploadResult(doc);
      // El archivo acaba de subirse: el antivirus (Lambda) lo escanea de forma
      // asíncrona, así que "Process" puede responder "aún escaneando" en los
      // primeros segundos. Intentamos procesar; si está escaneándose, el
      // documento queda listo en la lista y el usuario reintenta con "Process".
      await process.mutateAsync(doc.id);
      onDocumentCreated?.(doc.id);
      setFiles([]);
    } catch {
      /* errors exposed via upload.error / process.error */
    }
  };

  /** Reintenta el procesamiento del último documento subido (tras el escaneo AV). */
  const retryProcess = async () => {
    if (!uploadResult?.id) return;
    try {
      await process.mutateAsync(uploadResult.id);
      onDocumentCreated?.(uploadResult.id);
      setFiles([]);
    } catch {
      /* se vuelve a exponer en process.error */
    }
  };

  const reset = () => {
    setFiles([]);
    setUploadResult(null);
    upload.reset();
    process.reset();
    if (fileRef.current) fileRef.current.value = "";
  };

  const error = upload.error || process.error;

  /* El escaneo antivirus es asíncrono: "aún escaneando" no es un fallo, es un
     estado transitorio. Se detecta por el mensaje del backend y se muestra como
     aviso con opción de reintentar, no como error. "Bloqueado" sí es terminal. */
  const avMessage = (process.error?.message || "").toLowerCase();
  const avScanning = avMessage.includes("escane"); // "se está escaneando…"
  const avBlocked = avMessage.includes("bloqueado") || avMessage.includes("cuarentena");

  /* Detecta si el error es de validación de calidad (pre-upload rejection). */
  const qualityError = (() => {
    if (!upload.error) return null;
    const ext = upload.error.extensions;
    if (ext?.qualityScore !== undefined) return ext;
    if ((upload.error.message || "").toLowerCase().includes("quality")) {
      return { qualityScore: ext?.qualityScore, issues: ext?.issues ?? ext?.qualityIssues };
    }
    return null;
  })();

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
            onChange={(e) => { setDocumentType(e.target.value); setTypeError(false); }}
            disabled={isLoading}
          >
            <option value="" disabled>
              {t("ingest.selectType", "Please select a type…")}
            </option>
            {DOCUMENT_TYPES.map((dt) => (
              <option key={dt.value} value={dt.value}>{dt.label}</option>
            ))}
          </select>
          {typeError && !documentType && (
            <div className="mt-1 text-xs" style={{ color: "var(--red)" }}>
              {t("ingest.typeRequired", "Please select a document type.")}
            </div>
          )}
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
          aria-label={t("ingest.dropzone", "Drop files here or click to select")}
          onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") fileRef.current?.click(); }}
        >
          <input
            ref={fileRef}
            type="file"
            accept={ACCEPTED_FILES}
            multiple
            className="hidden"
            onChange={handleInputChange}
            disabled={isLoading}
          />
          <p style={{ color: "var(--text3)", fontSize: 13 }}>
            {t("ingest.dropHint", "Drag & drop files here, or click to browse")}
            <br />
            <span className="text-xs">JPG, PNG, PDF, XLSX, XLS — max {MAX_FILES} files, {MAX_TOTAL_SIZE / 1024 / 1024}MB total</span>
          </p>
          <p className="text-xs mt-1" style={{ color: "var(--text3)" }}>
            {t("ingest.multiHint", "You can upload multiple pages/images of the same document")}
          </p>
        </div>

        {/* File list / thumbnails */}
        {files.length > 0 && (
          <div className="mt-3">
            <div className="flex items-center gap-2 mb-2">
              <span className="text-xs font-medium" style={{ color: "var(--text1)" }}>
                {files.length} file{files.length > 1 ? "s" : ""} selected
              </span>
              <span className="text-xs" style={{ color: "var(--text3)" }}>
                ({(totalSize / 1024 / 1024).toFixed(2)} MB)
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              {files.map((f) => (
                <div
                  key={f.name}
                  className="flex items-center gap-1 px-2 py-1 rounded text-xs"
                  style={{ background: "var(--card2)", border: "1px solid var(--border)" }}
                >
                  {f.type.startsWith("image/") ? (
                    <img
                      src={URL.createObjectURL(f)}
                      alt={f.name}
                      className="w-8 h-8 object-cover rounded"
                    />
                  ) : (
                    <span className="w-8 h-8 flex items-center justify-center rounded" style={{ background: "var(--border)", fontSize: "var(--fs-xs)" }}>
                      {f.name.split(".").pop()?.toUpperCase()}
                    </span>
                  )}
                  <span className="max-w-[120px] truncate" title={f.name}>{f.name}</span>
                  <button
                    type="button"
                    className="ml-1 text-xs font-bold hover:opacity-70"
                    style={{ color: "var(--red)" }}
                    onClick={(e) => { e.stopPropagation(); removeFile(f.name); }}
                    disabled={isLoading}
                    aria-label={`Remove ${f.name}`}
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Validation errors */}
        {tooManyFiles && (
          <div className="mt-2 text-xs" style={{ color: "var(--red)" }}>
            Too many files. Maximum is {MAX_FILES}.
          </div>
        )}
        {tooLarge && (
          <div className="mt-2 text-xs" style={{ color: "var(--red)" }}>
            Total size exceeds {MAX_TOTAL_SIZE / 1024 / 1024}MB limit.
          </div>
        )}

        {/* Quality validation warning */}
        {qualityError && (
          <div className="mt-3 p-4 rounded-md" style={{ background: "rgba(245,158,11,.1)", border: "1px solid rgba(245,158,11,.4)" }}>
            <div className="flex items-center gap-2 mb-2">
              <Badge variant="gold">Poor Quality</Badge>
              <span className="text-xs font-semibold" style={{ color: "var(--text1)" }}>
                Quality: {qualityError.qualityScore ?? "?"}/100
              </span>
            </div>
            <p className="text-xs mb-2" style={{ color: "var(--text2)" }}>
              {t("ingest.qualityRejected", "This document was rejected due to low quality. Please try with a clearer scan.")}
            </p>
            {(qualityError.issues ?? qualityError.qualityIssues)?.length > 0 && (
              <ul className="list-disc list-inside text-xs" style={{ color: "var(--text2)" }}>
                {(qualityError.issues ?? qualityError.qualityIssues).map((issue, i) => (
                  <li key={i}>{issue}</li>
                ))}
              </ul>
            )}
          </div>
        )}

        {/* Antivirus en curso: aviso transitorio con opción de reintentar. */}
        {avScanning && (
          <div className="mt-3 p-3 rounded-md" style={{ background: "rgba(245,158,11,.1)", border: "1px solid rgba(245,158,11,.4)" }}>
            <div className="flex items-center gap-2 mb-1">
              <Badge variant="gold">⏳ Scanning</Badge>
              <span className="text-xs" style={{ color: "var(--text2)" }}>
                {t("ingest.avScanning", "The file is being scanned for viruses. It was uploaded and will be processable in a few seconds.")}
              </span>
            </div>
            <button type="button" className="dash-btn dash-btn-o text-xs mt-1" onClick={retryProcess} disabled={process.isPending}>
              {process.isPending ? t("ingest.processing", "Processing…") : t("ingest.retryProcess", "Retry processing")}
            </button>
          </div>
        )}

        {/* Antivirus bloqueó el archivo: error terminal. */}
        {avBlocked && (
          <div className="mt-3 p-3 rounded-md" style={{ background: "rgba(230,57,70,.1)", border: "1px solid rgba(230,57,70,.3)" }}>
            <span style={{ color: "var(--red)", fontSize: 12 }}>⚠ {t("ingest.avBlocked", "The document was blocked by the antivirus.")}</span>
          </div>
        )}

        {/* Generic error (non-quality, non-antivirus) */}
        {error && !qualityError && !avScanning && !avBlocked && (
          <div className="mt-3 p-3 rounded-md" style={{ background: "rgba(230,57,70,.1)", border: "1px solid rgba(230,57,70,.3)" }}>
            <span style={{ color: "var(--red)", fontSize: 12 }}>⚠ {error.message}</span>
          </div>
        )}

        {/* Actions */}
        <div className="flex gap-2 mt-4">
          <button
            type="button"
            className="dash-btn dash-btn-g"
            disabled={files.length === 0 || isLoading || hasValidationError}
            onClick={handleSubmit}
          >
            {isLoading ? t("ingest.processing", "Processing…") : t("ingest.uploadBtn", "Upload & Process")}
          </button>
          {files.length > 0 && (
            <button type="button" className="dash-btn dash-btn-o" onClick={reset} disabled={isLoading}>
              {t("common.cancel", "Cancel")}
            </button>
          )}
        </div>

        {/* Success feedback */}
        {upload.isSuccess && process.isSuccess && (
          <div className="mt-3 flex items-center gap-2">
            <Badge variant="green">Submitted</Badge>
            <span className="text-xs" style={{ color: "var(--text2)" }}>
              {uploadResult?.fileCount ?? files.length} file{(uploadResult?.fileCount ?? files.length) > 1 ? "s" : ""} uploaded successfully
            </span>
          </div>
        )}
      </CardBody>
    </Card>
  );
};

export default DocumentUpload;
