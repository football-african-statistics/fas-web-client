import { useEffect, useState } from "react";
import PropTypes from "prop-types";
import { useTranslation } from "react-i18next";
import { Card, CardBody, CardHead } from "../../../components/atoms/Card";
import Badge from "../../../components/atoms/Badge";
import Pagination from "../../../components/molecules/Pagination";
import { useDocument, useDocuments, useDeleteDocument, useReopenDocument } from "../hooks/useIngest";
import { formatDayMonthYear } from "../../../lib/dateTime";
import Icon from "../../../components/atoms/Icon";

const STATUS_VARIANT = {
  UPLOADED: "dim",
  PROCESSING: "blue",
  EXTRACTED: "gold",
  LLM_PROCESSING: "blue",
  REVIEW: "gold",
  APPROVED: "green",
  REJECTED: "red",
  POOR_QUALITY: "red",
  FAILED: "red",
};

const AV_VARIANT = { PENDING: "gold", CLEAN: "green", INFECTED: "red", ERROR: "gold" };
const AV_LABEL = { PENDING: "⏳ Scanning", CLEAN: "✓ Clean", INFECTED: "⚠ Threat", ERROR: "AV error" };

const formatDate = (iso) => {
  const day = formatDayMonthYear(iso);
  if (!day || day === iso) return iso ? "—" : "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return String(iso);
  const pad = (n) => String(n).padStart(2, "0");
  return `${day} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

/**
 * Confirmation popup overlay.
 */
const ConfirmDialog = ({ open, title, message, onConfirm, onCancel, loading, error }) => {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center"
      style={{ background: "rgba(0,0,0,.6)" }}
      onClick={onCancel}
    >
      <div
        className="rounded-lg p-6 max-w-sm w-full mx-4 shadow-xl"
        style={{ background: "var(--card1, #1e1e2e)", border: "1px solid var(--border)" }}
        onClick={(e) => e.stopPropagation()}
      >
        <h3 className="text-base font-semibold mb-2" style={{ color: "var(--text1)" }}>{title}</h3>
        <p className="text-sm mb-5" style={{ color: "var(--text2)" }}>{message}</p>
        {error && (
          <p className="text-xs mb-4" style={{ color: "var(--red)" }}>
            {error}
          </p>
        )}
        <div className="flex justify-end gap-3">
          <button type="button" className="dash-btn dash-btn-o text-sm" onClick={onCancel} disabled={loading}>
            Cancel
          </button>
          <button
            type="button"
            className="dash-btn text-sm"
            style={{ background: "var(--red)", color: "#fff" }}
            onClick={onConfirm}
            disabled={loading}
          >
            {loading ? "Deleting…" : "Delete"}
          </button>
        </div>
      </div>
    </div>
  );
};
ConfirmDialog.propTypes = {
  open: PropTypes.bool.isRequired,
  title: PropTypes.string.isRequired,
  message: PropTypes.string.isRequired,
  onConfirm: PropTypes.func.isRequired,
  onCancel: PropTypes.func.isRequired,
  loading: PropTypes.bool,
  error: PropTypes.string,
};

/**
 * Modal para ver TODOS los archivos de un documento (páginas de un mismo envío).
 * La página 1 es el original; las demás vienen en `additionalFileUrls`.
 */
const FilesModal = ({ open, doc, onClose, onReview, onDelete }) => {
  const [activeState, setActiveState] = useState({ docId: null, index: 0 });
  // Al cambiar de documento, la primera página vuelve a ser la activa sin
  // escribir estado síncronamente dentro de un efecto.
  const active = activeState.docId === doc?.id ? activeState.index : 0;
  const setActive = (index) => setActiveState({ docId: doc?.id ?? null, index });

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open || !doc) return null;

  const baseName = doc.originalFilename || "document";
  const isImage = /\.(jpe?g|png|gif|webp)$/i.test(baseName);
  const isPdf = /\.pdf$/i.test(baseName);
  const files = [
    { url: doc.originalUrl, label: `1 · ${baseName}` },
    ...(doc.additionalFileUrls || []).map((url, i) => ({
      url,
      label: `${i + 2} · ${baseName} (p${i + 2})`,
    })),
  ].filter((f) => !!f.url);
  const current = files[active] || files[0];
  const canReview = ["REVIEW", "EXTRACTED"].includes(doc.status);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 overflow-hidden"
      style={{ background: "rgba(0,0,0,.7)" }}
      onClick={onClose}
    >
      <div
        className="rounded-lg w-full max-w-4xl shadow-xl flex flex-col min-h-0"
        style={{
          background: "var(--card1, #1e1e2e)",
          border: "1px solid var(--border)",
          maxHeight: "calc(100vh - 1.5rem)",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="flex items-center justify-between px-5 py-3 border-b"
          style={{ borderColor: "var(--border)" }}
        >
          <div className="min-w-0">
            <h3 className="text-base font-semibold truncate" style={{ color: "var(--text1)" }}>
              {baseName}
            </h3>
            <p className="text-xs" style={{ color: "var(--text3)" }}>
              {files.length} {files.length === 1 ? "file" : "files"}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {canReview && (
              <button
                type="button"
                className="dash-btn dash-btn-g text-xs"
                onClick={() => { onClose?.(); onReview?.(doc); }}
              >
                Review
              </button>
            )}
            <button
              type="button"
              className="dash-btn text-xs"
              style={{ background: "var(--red)", color: "#fff" }}
              onClick={() => { onClose?.(); onDelete?.(doc); }}
            >
              Delete
            </button>
            <button
              type="button"
              className="dash-btn dash-btn-o text-sm"
              onClick={onClose}
              aria-label="Close"
            >
              <Icon name="x" size={15} />
            </button>
          </div>
        </div>

        <div className="flex flex-1 min-h-0">
          {/* Tira de miniaturas */}
          <div
            className="w-28 sm:w-36 overflow-y-auto p-2 flex flex-col gap-2 border-r shrink-0"
            style={{ borderColor: "var(--border)" }}
          >
            {files.map((file, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setActive(i)}
                className="rounded p-1 text-left transition-colors"
                style={{
                  background: i === active ? "var(--card2, rgba(255,255,255,.08))" : "transparent",
                  border: `1px solid ${i === active ? "var(--blue, #3b82f6)" : "var(--border)"}`,
                }}
                title={file.label}
              >
                {isImage ? (
                  <img
                    src={file.url}
                    alt={`Page ${i + 1}`}
                    className="w-full h-20 object-cover rounded"
                  />
                ) : (
                  <div className="w-full h-20 flex items-center justify-center text-3xl">
                    <Icon name={isPdf ? "file-text" : "paperclip"} size={28} />
                  </div>
                )}
                <span className="block text-xs mt-1 truncate" style={{ color: "var(--text2)" }}>
                  {i + 1}
                </span>
              </button>
            ))}
          </div>

          {/* Visor del archivo seleccionado */}
          <div className="flex-1 min-w-0 flex flex-col p-4">
            <div className="flex-1 min-h-0 flex items-center justify-center overflow-auto">
              {isImage ? (
                <img
                  src={current.url}
                  alt={current.label}
                  className="max-h-[52vh] max-w-full object-contain"
                />
              ) : isPdf ? (
                <iframe
                  src={current.url}
                  title={current.label}
                  className="w-full h-[52vh] rounded"
                />
              ) : (
                <a
                  href={current.url}
                  target="_blank"
                  rel="noreferrer"
                  className="underline"
                  style={{ color: "var(--blue, #3b82f6)" }}
                >
                  {current.label}
                </a>
              )}
            </div>
            <div
              className="flex items-center justify-between gap-2 pt-3 mt-3 border-t"
              style={{ borderColor: "var(--border)" }}
            >
              <span className="text-xs truncate max-w-[45%]" style={{ color: "var(--text2)" }} title={current.label}>
                {current.label}
              </span>
              <div className="flex gap-2 shrink-0">
                <a
                  href={current.url}
                  target="_blank"
                  rel="noreferrer"
                  className="dash-btn dash-btn-o text-xs"
                >
                  ↗ Open
                </a>
                <a href={current.url} download={current.label} className="dash-btn dash-btn-g text-xs">
                  ↓ Download
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
FilesModal.propTypes = {
  open: PropTypes.bool.isRequired,
  doc: PropTypes.object,
  onClose: PropTypes.func.isRequired,
  onReview: PropTypes.func,
  onDelete: PropTypes.func,
};

/**
 * Tabla de documentos de ingesta. Muestra filename, tipo, status, fecha.
 * Click en un documento dispara onSelect para abrir tracker o review.
 */
const STATUS_FILTERS = [
  { value: null, label: "All" },
  { value: "UPLOADED", label: "Uploaded" },
  { value: "PROCESSING", label: "Processing" },
  { value: "EXTRACTED", label: "Extracted" },
  { value: "REVIEW", label: "Pending Review" },
  { value: "APPROVED", label: "Approved" },
  { value: "REJECTED", label: "Rejected" },
  { value: "POOR_QUALITY", label: "Poor Quality" },
  { value: "FAILED", label: "Failed" },
];

const DOCUMENT_TYPES = [
  "ACADEMY", "COACH_PROFILE", "MATCH_SHEET", "PLAYER_CV", "REFEREE_APPOINTMENT",
  "REFEREE_EVALUATION", "REFEREE_LIST", "REFEREE_PROFILE", "SQUAD_LIST", "TRANSFER_DOC", "UNCLASSIFIED",
];

/** Corta un nombre largo para que no desborde la tabla; el título muestra el completo. */
const truncate = (value, max = 42) => {
  const s = String(value ?? "");
  return s.length > max ? `${s.slice(0, max - 1)}…` : s;
};

const DocumentList = ({ onSelect, selectedId, onDeleted }) => {
  const { t } = useTranslation();
  const [statusFilter, setStatusFilter] = useState(null);
  const [typeFilter, setTypeFilter] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const { data: documents, isLoading, error } = useDocuments(
    { status: statusFilter, documentType: typeFilter || undefined, search },
    page,
  );
  const deleteMutation = useDeleteDocument();
  const reopenMutation = useReopenDocument();
  const [reopenError, setReopenError] = useState("");
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [filesTarget, setFilesTarget] = useState(null);
  /* Consulta fresca al abrir el modal: las presigned URLs de la lista pueden
     haber caducado (staleTime de 30 s, sin refetch en documentos terminales). */
  const { data: freshDoc } = useDocument(filesTarget?.id ?? null);

  const handleFilter = (value) => {
    setStatusFilter(value);
    setPage(1);
  };

  const handleType = (value) => {
    setTypeFilter(value);
    setPage(1);
  };

  const handleSearch = (value) => {
    setSearch(value);
    setPage(1);
  };

  if (isLoading) {
    return (
      <Card>
        <CardHead title={t("ingest.documents", "Documents")} />
        <CardBody>
          <p className="text-sm" style={{ color: "var(--text3)" }}>{t("common.loading", "Loading…")}</p>
        </CardBody>
      </Card>
    );
  }

  if (error) {
    return (
      <Card>
        <CardHead title={t("ingest.documents", "Documents")} />
        <CardBody>
          <Badge variant="red">Error: {error.message}</Badge>
        </CardBody>
      </Card>
    );
  }

  const rows = documents?.items ?? [];
  const meta = documents?.meta;

  return (
    <>
      <div className="table-controls table-controls-top" style={{ alignItems: "flex-start" }}>
        <div>
          {/* Status filter tabs */}
          <div className="flex gap-1 mb-3 flex-wrap">
            {STATUS_FILTERS.map((f) => (
              <button
                key={f.value ?? "all"}
                type="button"
                className={`px-3 py-1 rounded text-xs font-medium transition-colors ${
                  statusFilter === f.value
                    ? "text-white"
                    : "hover:bg-white/10"
                }`}
                style={
                  statusFilter === f.value
                    ? { background: "var(--blue, #3b82f6)" }
                    : { color: "var(--text2)", border: "1px solid var(--border)" }
                }
                onClick={() => handleFilter(f.value)}
              >
                {f.label}
              </button>
            ))}
          </div>

          {/* Type + filename filters */}
          <div className="flex gap-2 flex-wrap items-center">
            <select
              className="dash-input text-xs"
              style={{ width: "auto" }}
              value={typeFilter}
              onChange={(e) => handleType(e.target.value)}
              aria-label={t("ingest.filterType", "Filter by document type")}
            >
              <option value="">{t("ingest.allTypes", "All types")}</option>
              {DOCUMENT_TYPES.map((type) => (
                <option key={type} value={type}>{type}</option>
              ))}
            </select>
            <input
              className="dash-input text-xs"
              style={{ width: 240 }}
              type="text"
              value={search}
              onChange={(e) => handleSearch(e.target.value)}
              placeholder={t("ingest.searchFilename", "Search filename…")}
              aria-label={t("ingest.searchFilename", "Search filename…")}
            />
            {(typeFilter || search) && (
              <button
                type="button"
                className="dash-btn dash-btn-o text-xs"
                onClick={() => { setTypeFilter(""); setSearch(""); setPage(1); }}
              >
                {t("common.clear", "Clear")}
              </button>
            )}
          </div>
        </div>
      </div>

      <Card
        style={{
          maxHeight: "55vh",
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
        }}
      >
        <CardHead
          title={t("ingest.documents", "Documents")}
          right={<Badge variant="dim">{meta?.total ?? rows.length}</Badge>}
          style={{ flexShrink: 0 }}
        />
        <CardBody style={{ overflowY: "auto", overflowX: "auto", minHeight: 0, flex: 1 }}>
          {reopenError && (
            <p className="text-xs mb-2" style={{ color: "var(--red)" }}>{reopenError}</p>
          )}
          {rows.length === 0 ? (
          <p className="text-sm" style={{ color: "var(--text3)" }}>{t("ingest.noDocs", "No documents yet. Upload one above.")}</p>
        ) : (
          <table className="w-full">
            <thead>
              <tr>
                <th className="text-left text-xs pb-2" style={{ color: "var(--text3)" }}>ID</th>
                <th className="text-left text-xs pb-2" style={{ color: "var(--text3)" }}>Filename</th>
                <th className="text-center text-xs pb-2" style={{ color: "var(--text3)" }}>Type</th>
                {/* <th className="text-left text-xs pb-2" style={{ color: "var(--text3)" }}>Entity</th> */}
                <th className="text-center text-xs pb-2" style={{ color: "var(--text3)" }}>Status</th>
                <th className="text-center text-xs pb-2" style={{ color: "var(--text3)" }}>Antivirus</th>
                <th className="text-center text-xs pb-2" style={{ color: "var(--text3)" }}>Quality</th>
                <th className="text-left text-xs pb-2" style={{ color: "var(--text3)" }}>Date</th>
                <th className="text-center text-xs pb-2" style={{ color: "var(--text3)" }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((doc) => {
                const isActive = doc.id === selectedId;
                const isProcessing = ["PROCESSING", "EXTRACTED", "LLM_PROCESSING", "UPLOADED"].includes(doc.status);
                const isReviewable = doc.status === "REVIEW";
                const isPoor = doc.status === "POOR_QUALITY";

                return (
                  <tr
                    key={doc.id}
                    className={`border-t cursor-pointer transition-colors ${
                      isActive
                        ? "bg-blue-500/10"
                        : isPoor
                          ? "bg-red-500/5 hover:bg-red-500/10"
                          : "hover:bg-white/5"
                    }`}
                    style={{ borderColor: isPoor ? "rgba(230,57,70,.35)" : "var(--border)" }}
                    title={isPoor ? (doc.errorMessage || t("ingest.poorQualityHint", "Low quality — little or unreadable text")) : undefined}
                    onClick={() => onSelect?.(doc)}
                  >
                    <td className="py-2 text-xs font-mono" style={{ color: "var(--text3)" }}>
                      <span title={doc.id}>{truncate(doc.id, 12)}</span>
                    </td>
                    <td className="py-2 text-sm">
                      <span title={doc.originalFilename} className="block max-w-[180px] truncate">
                        {truncate(doc.originalFilename, 28)}
                      </span>
                    </td>
                    <td className="py-2 text-center">
                      <Badge variant="blue">{doc.documentType}</Badge>
                    </td>
                    {/* <td className="py-2 text-xs" style={{ color: "var(--text2)" }}>
                      {doc.targetEntityLabel ? (
                        doc.targetEntityId ? (
                          <a
                            href={`/${doc.documentType === "MATCH_SHEET" ? "matches" : "players"}/${doc.targetEntityId}`}
                            onClick={(e) => e.stopPropagation()}
                            className="underline"
                            style={{ color: "var(--blue, #3b82f6)" }}
                            title={doc.targetEntityId}
                          >
                            {truncate(doc.targetEntityLabel, 32)}
                          </a>
                        ) : (
                          <span title={doc.targetEntityLabel}>{truncate(doc.targetEntityLabel, 32)}</span>
                        )
                      ) : (
                        <span style={{ color: "var(--text3)" }}>—</span>
                      )}
                    </td> */}
                    <td className="py-2 text-center">
                      <Badge variant={STATUS_VARIANT[doc.status] || "dim"}>{doc.status}</Badge>
                    </td>
                    <td className="py-2 text-center">
                      {doc.avStatus
                        ? <Badge variant={AV_VARIANT[doc.avStatus] || "gray"}>{AV_LABEL[doc.avStatus] || doc.avStatus}</Badge>
                        : <span className="text-xs" style={{ color: "var(--text3)" }}>—</span>}
                    </td>
                    <td className="py-2 text-center">
                      {doc.status === "POOR_QUALITY" ? (
                        <Badge variant="red">Poor</Badge>
                      ) : doc.status === "FAILED" ? (
                        <Badge variant="red">{t("ingest.failed", "Failed")}</Badge>
                      ) : doc.status === "APPROVED" ? (
                        <span className="text-xs" style={{ color: "var(--green)" }}><Icon name="check" size={13} /> OK</span>
                      ) : doc.status === "REVIEW" || doc.status === "EXTRACTED" ? (
                        <span className="text-xs" style={{ color: "var(--text3)" }}>Pending</span>
                      ) : (
                        <span className="text-xs" style={{ color: "var(--text3)" }}>—</span>
                      )}
                    </td>
                    <td className="py-2 text-xs" style={{ color: "var(--text2)" }}>{formatDate(doc.createdAt)}</td>
                    <td className="py-2 text-center flex items-center justify-center gap-1">
                      {isProcessing && (
                        <button type="button" className="dash-btn dash-btn-o text-xs" onClick={(e) => { e.stopPropagation(); onSelect?.(doc); }}>
                          Track
                        </button>
                      )}
                      {isReviewable && (
                        <button type="button" className="dash-btn dash-btn-g text-xs" onClick={(e) => { e.stopPropagation(); onSelect?.(doc); }}>
                          Review
                        </button>
                      )}
                      {(doc.status === "APPROVED" || doc.status === "REJECTED") && (
                        <button
                          type="button"
                          className="dash-btn dash-btn-o text-xs"
                          title={t("ingest.reopenHint", "Reopen for review. The existing entity will be updated on re-approval.")}
                          onClick={(e) => {
                            e.stopPropagation();
                            setReopenError("");
                            reopenMutation.mutate(doc.id, {
                              onSuccess: () => onSelect?.({ ...doc, status: "REVIEW" }),
                              onError: (err) => setReopenError(err?.message || "Could not reopen"),
                            });
                          }}
                        >
                          Reopen
                        </button>
                      )}
                      {doc.originalUrl && (
                        <>
                          <button
                            type="button"
                            className="dash-btn dash-btn-o text-xs"
                            onClick={(e) => { e.stopPropagation(); setFilesTarget(doc); }}
                            title={t("ingest.viewFiles", "View all files")}
                          >
                            <Icon name="eye" size={14} /> {t("ingest.files", "Files")}
                            {(doc.additionalFileUrls?.length || 0) > 0
                              ? ` (${doc.additionalFileUrls.length + 1})`
                              : ""}
                          </button>
                          <a
                            href={doc.originalUrl}
                            download={doc.originalFilename || "document"}
                            target="_blank"
                            rel="noreferrer"
                            className="dash-btn dash-btn-o text-xs"
                            onClick={(e) => e.stopPropagation()}
                            title={t("ingest.downloadOriginal", "Download original document")}
                          >
                            ↓ {t("ingest.download", "Download")}
                          </a>
                        </>
                      )}
                      <button
                        type="button"
                        className="dash-btn text-xs"
                        style={{ background: "var(--red)", color: "#fff" }}
                        onClick={(e) => {
                          e.stopPropagation();
                          deleteMutation.reset();
                          setDeleteTarget(doc);
                        }}
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          )}
        </CardBody>
      </Card>

      {meta && meta.totalPages > 1 && (
        <div className="table-controls table-controls-bottom" style={{ fontSize: 12, color: "var(--text2)" }}>
          <Pagination
            page={meta.page}
            totalPages={meta.totalPages}
            onPageChange={setPage}
            previousLabel={t("common.previous", "Previous")}
            nextLabel={t("common.next", "Next")}
          />
          <span className="text-xs" style={{ color: "var(--text3)" }}>
            {t("ingest.page", "Page")} {meta.page} / {meta.totalPages}
            {" · "}
            {meta.total} {t("ingest.documents", "documents").toLowerCase()}
          </span>
        </div>
      )}

      {/* Visor de todos los archivos del documento */}
      <FilesModal
        open={!!filesTarget}
        doc={(freshDoc?.id === filesTarget?.id ? freshDoc : filesTarget) || null}
        onClose={() => setFilesTarget(null)}
        onReview={(d) => onSelect?.(d)}
        onDelete={(d) => { deleteMutation.reset(); setDeleteTarget(d); }}
      />

      {/* Delete confirmation popup */}
      <ConfirmDialog
        open={!!deleteTarget}
        title={t("ingest.deleteTitle", "Delete Document")}
        message={t("ingest.deleteMessage", "Are you sure you want to delete this document? All associated files will be permanently removed.")}
        loading={deleteMutation.isPending}
        error={deleteMutation.isError ? (deleteMutation.error?.message || t("ingest.deleteError", "Could not delete the document. Please try again.")) : null}
        onCancel={() => {
          if (deleteMutation.isPending) return;
          deleteMutation.reset();
          setDeleteTarget(null);
        }}
        onConfirm={() => {
          const target = deleteTarget;
          deleteMutation.mutate(target.id, {
            onSuccess: () => {
              setDeleteTarget(null);
              onDeleted?.(target.id);
            },
          });
        }}
      />
    </>
  );
};

DocumentList.propTypes = {
  onSelect: PropTypes.func,
  selectedId: PropTypes.string,
  onDeleted: PropTypes.func,
};

export default DocumentList;
