import { useState } from "react";
import PropTypes from "prop-types";
import { useTranslation } from "react-i18next";
import { Card, CardBody, CardHead } from "../../../components/atoms/Card";
import Badge from "../../../components/atoms/Badge";
import { useDocuments, useDeleteDocument } from "../hooks/useIngest";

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
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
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
];

const DOCUMENT_TYPES = [
  "COACH_PROFILE", "MATCH_SHEET", "PLAYER_CV", "REFEREE_APPOINTMENT",
  "REFEREE_EVALUATION", "REFEREE_LIST", "REFEREE_PROFILE", "SQUAD_LIST", "TRANSFER_DOC",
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
  const [deleteTarget, setDeleteTarget] = useState(null);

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
    <Card style={{ overflowX: "auto" }}>
      <CardHead title={t("ingest.documents", "Documents")} right={<Badge variant="dim">{meta?.total ?? rows.length}</Badge>} />
      <CardBody>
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
        <div className="flex gap-2 mb-4 flex-wrap items-center">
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

        {rows.length === 0 ? (
          <p className="text-sm" style={{ color: "var(--text3)" }}>{t("ingest.noDocs", "No documents yet. Upload one above.")}</p>
        ) : (
          <table className="w-full">
            <thead>
              <tr>
                <th className="text-left text-xs pb-2" style={{ color: "var(--text3)" }}>ID</th>
                <th className="text-left text-xs pb-2" style={{ color: "var(--text3)" }}>Filename</th>
                <th className="text-center text-xs pb-2" style={{ color: "var(--text3)" }}>Type</th>
                <th className="text-left text-xs pb-2" style={{ color: "var(--text3)" }}>Entity</th>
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
                      <span title={doc.originalFilename} className="block max-w-[260px] truncate">
                        {truncate(doc.originalFilename, 42)}
                      </span>
                    </td>
                    <td className="py-2 text-center">
                      <Badge variant="blue">{doc.documentType}</Badge>
                    </td>
                    <td className="py-2 text-xs" style={{ color: "var(--text2)" }}>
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
                    </td>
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
                      ) : doc.status === "APPROVED" ? (
                        <span className="text-xs" style={{ color: "var(--green)" }}>✓ OK</span>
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
                      {doc.originalUrl && (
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

        {/* Pagination */}
        {meta && meta.totalPages > 1 && (
          <div className="flex items-center justify-between mt-4 gap-2 flex-wrap">
            <button
              type="button"
              className="dash-btn dash-btn-o text-xs"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              ‹ {t("common.previous", "Previous")}
            </button>
            <span className="text-xs" style={{ color: "var(--text3)" }}>
              {t("ingest.page", "Page")} {meta.page} / {meta.totalPages}
              {" · "}
              {meta.total} {t("ingest.documents", "documents").toLowerCase()}
            </span>
            <button
              type="button"
              className="dash-btn dash-btn-o text-xs"
              disabled={!meta.hasNextPage}
              onClick={() => setPage((p) => p + 1)}
            >
              {t("common.next", "Next")} ›
            </button>
          </div>
        )}
      </CardBody>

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
    </Card>
  );
};

DocumentList.propTypes = {
  onSelect: PropTypes.func,
  selectedId: PropTypes.string,
  onDeleted: PropTypes.func,
};

export default DocumentList;
