import Icon from "../../../components/atoms/Icon";
import { useEffect, useRef, useState } from "react";
import PropTypes from "prop-types";
import { useTranslation } from "react-i18next";
import { Card, CardBody, CardHead } from "../../../components/atoms/Card";
import Badge from "../../../components/atoms/Badge";
import { useDocumentProgress } from "../hooks/useDocumentProgress";
import { useProcessDocument } from "../hooks/useIngest";
import {
  COLD_START_ESTIMATE_SECONDS,
  shouldShowColdStartNotice,
} from "../utils/coldStart";

/**
 * Pipeline states en orden. El stepper marca como completados todos los estados
 * anteriores al activo y como pendientes los posteriores.
 */
const PIPELINE_STEPS = [
  { key: "UPLOADED", label: "Uploaded" },
  { key: "PROCESSING", label: "Processing (OCR)" },
  { key: "EXTRACTED", label: "Text Extracted" },
  { key: "LLM_PROCESSING", label: "Extracting Data" },
  { key: "REVIEW", label: "Ready for Review" },
];

/** Orden numérico de cada status para comparación (incluye los terminales). */
const STATUS_ORDER = {
  UPLOADED: 0,
  PROCESSING: 1,
  EXTRACTED: 2,
  LLM_PROCESSING: 3,
  REVIEW: 4,
  APPROVED: 5,
  REJECTED: 5,
  POOR_QUALITY: -1,
  FAILED: -1,
};

const StepIcon = ({ state }) => {
  if (state === "completed") {
    return (
      <div className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold" style={{ background: "var(--green)", color: "#fff" }}>
        <Icon name="check" size={13} />
      </div>
    );
  }
  if (state === "active") {
    return (
      <div className="w-6 h-6 rounded-full flex items-center justify-center text-xs" style={{ background: "var(--blue, #3b82f6)", color: "#fff" }}>
        <span className="animate-pulse"><Icon name="circle" size={10} /></span>
      </div>
    );
  }
  /* pending */
  return (
    <div className="w-6 h-6 rounded-full flex items-center justify-center text-xs" style={{ background: "var(--card2)", color: "var(--text3)", border: "1px solid var(--border)" }}>
      ○
    </div>
  );
};
StepIcon.propTypes = { state: PropTypes.oneOf(["completed", "active", "pending"]).isRequired };

/**
 * ProgressTracker — stepper vertical con estados del pipeline de ingesta.
 * Se conecta por subscription al documentId para actualizaciones en tiempo real.
 */
const ProgressTracker = ({ documentId, onStatusChange }) => {
  const { t } = useTranslation();
  const { progress, error, isConnected } = useDocumentProgress(documentId);
  const requeue = useProcessDocument();
  const [elapsedMs, setElapsedMs] = useState(0);

  const currentStatus = progress?.status ?? "UPLOADED";
  const isFailed = currentStatus === "FAILED";
  const isPoorQuality = currentStatus === "POOR_QUALITY";
  const isComplete = currentStatus === "APPROVED" || currentStatus === "REJECTED";
  const isStarting = ["UPLOADED", "PROCESSING"].includes(currentStatus);
  const showColdStart = isStarting && shouldShowColdStartNotice(elapsedMs, currentStatus);

  useEffect(() => {
    if (!["UPLOADED", "PROCESSING"].includes(currentStatus)) return undefined;
    const startedAt = Date.now();
    const timer = setInterval(() => setElapsedMs(Date.now() - startedAt), 1000);
    return () => clearInterval(timer);
  }, [documentId, currentStatus]);

  /* Notifica al padre cada vez que el status normalizado cambia. */
  const lastNotified = useRef(null);
  useEffect(() => {
    if (progress?.status && progress.status !== lastNotified.current) {
      lastNotified.current = progress.status;
      onStatusChange?.(progress.status);
    }
  }, [progress?.status, onStatusChange]);

  /* Find active index — use STATUS_ORDER for statuses that may skip steps. */
  const currentOrder = STATUS_ORDER[currentStatus] ?? 0;
  const activeIdx = isComplete
    ? PIPELINE_STEPS.length /* all completed */
    : PIPELINE_STEPS.findIndex((s) => STATUS_ORDER[s.key] >= currentOrder);

  return (
    <Card>
      <CardHead
        title={t("ingest.progress", "Processing Progress")}
        right={
          isConnected
            ? <Badge variant="green">Live</Badge>
            : <Badge variant="dim">Disconnected</Badge>
        }
      />
      <CardBody>
        {/* Stepper vertical */}
        <div className="flex flex-col gap-0">
          {PIPELINE_STEPS.map((step, idx) => {
            let state = "pending";
            if (isFailed) {
              /* Show steps up to where it failed as completed, current as active */
              const failedAt = PIPELINE_STEPS.findIndex((s) => STATUS_ORDER[s.key] >= currentOrder);
              state = idx < failedAt ? "completed" : idx === failedAt ? "active" : "pending";
            } else if (isComplete) {
              state = "completed";
            } else if (idx < activeIdx) {
              state = "completed";
            } else if (idx === activeIdx) {
              state = "active";
            }

            return (
              <div key={step.key} className="flex items-start gap-3">
                {/* Linea + icono */}
                <div className="flex flex-col items-center">
                  <StepIcon state={state} />
                  {idx < PIPELINE_STEPS.length - 1 && (
                    <div className="w-px h-6" style={{ background: state === "completed" ? "var(--green)" : "var(--border)" }} />
                  )}
                </div>
                {/* Texto */}
                <div className="pt-0.5">
                  <span className={`text-sm ${state === "active" ? "font-semibold" : ""}`} style={{ color: state === "pending" ? "var(--text3)" : "var(--text1)" }}>
                    {step.label}
                  </span>
                  {state === "active" && progress?.message && (
                    <p className="text-xs mt-0.5" style={{ color: "var(--text3)" }}>{progress.message}</p>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Cold-start notice: Modal can take ~46-50 s to start after scale-to-zero. */}
        {showColdStart && (
          <div className="mt-4 p-3 rounded-md" role="status" aria-live="polite" style={{ background: "rgba(59,130,246,.08)", border: "1px solid rgba(59,130,246,.3)" }}>
            <p className="text-xs" style={{ color: "var(--text2)" }}>
              {t(
                "ingest.coldStart",
                "The OCR processor is starting. This can take up to {{seconds}} seconds after a period of inactivity.",
                { seconds: COLD_START_ESTIMATE_SECONDS },
              )}
            </p>
          </div>
        )}

        {/* Technical failure (after retries): distinct from poor document quality. */}
        {isFailed && (
          <div className="mt-4 p-3 rounded-md" style={{ background: "rgba(230,57,70,.1)", border: "1px solid rgba(230,57,70,.3)" }}>
            <Badge variant="red">{t("ingest.failed", "Processing failed")}</Badge>
            <p className="mt-1 text-xs" style={{ color: "var(--red)" }}>
              {progress?.error ?? error?.message ?? t("ingest.unknownError", "An unknown error occurred")}
            </p>
            {progress?.message && (
              <p className="mt-1 text-xs" style={{ color: "var(--text2)" }}>{progress.message}</p>
            )}
            <button
              type="button"
              className="dash-btn dash-btn-o text-xs mt-3"
              disabled={requeue.isPending}
              onClick={() => requeue.mutate(documentId)}
            >
              {requeue.isPending
                ? t("ingest.requeueing", "Requeueing…")
                : t("ingest.requeue", "Retry processing")}
            </button>
            {requeue.isError && (
              <p className="mt-2 text-xs" style={{ color: "var(--red)" }}>{requeue.error?.message}</p>
            )}
          </div>
        )}

        {/* Poor quality warning */}
        {isPoorQuality && (
          <div className="mt-4 p-3 rounded-md" style={{ background: "rgba(245,158,11,.1)", border: "1px solid rgba(245,158,11,.4)" }}>
            <Badge variant="gold">Poor Quality</Badge>
            <p className="mt-1 text-xs" style={{ color: "var(--text2)" }}>
              {progress?.message ?? t("ingest.poorQuality", "The document quality is too low for reliable extraction.")}
            </p>
            {progress?.error && (
              <p className="mt-1 text-xs" style={{ color: "var(--text3)" }}>{progress.error}</p>
            )}
          </div>
        )}

        {/* Connection error (no data yet) */}
        {error && !progress && (
          <div className="mt-4 p-3 rounded-md" style={{ background: "rgba(230,57,70,.1)", border: "1px solid rgba(230,57,70,.3)" }}>
            <span className="text-xs" style={{ color: "var(--red)" }}><Icon name="triangle-alert" size={13} /> {error.message}</span>
          </div>
        )}
      </CardBody>
    </Card>
  );
};

ProgressTracker.propTypes = {
  documentId: PropTypes.string.isRequired,
  onStatusChange: PropTypes.func,
};

export default ProgressTracker;
