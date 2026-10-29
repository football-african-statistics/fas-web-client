import { useEffect } from "react";
import PropTypes from "prop-types";
import { useTranslation } from "react-i18next";

/**
 * Modal de confirmación genérico (overlay centrado). Pensado para acciones
 * destructivas: muestra título + mensaje, botón de confirmar con estado de
 * loading y botón de cancelar. Se cierra con fuera / Escape (salvo mientras
 * está en loading, para no interrumpir la operación).
 */
const ConfirmModal = ({
  open,
  title,
  message,
  confirmLabel,
  cancelLabel,
  loading = false,
  danger = true,
  onConfirm,
  onCancel,
}) => {
  const { t } = useTranslation();

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape" && !loading) onCancel?.();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, loading, onCancel]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center"
      style={{ background: "rgba(0,0,0,.6)" }}
      onClick={() => !loading && onCancel?.()}
      role="presentation"
    >
      <div
        className="rounded-lg p-6 mx-4 shadow-xl"
        style={{ background: "var(--card1, #1e1e2e)", border: "1px solid var(--border)", width: "min(420px, 92vw)" }}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
      >
        <h3 className="text-base font-semibold mb-2" style={{ color: "var(--text1)" }}>
          {title}
        </h3>
        <p className="text-sm mb-5" style={{ color: "var(--text2)" }}>
          {message}
        </p>
        <div className="flex justify-end gap-3">
          <button
            type="button"
            className="dash-btn dash-btn-o text-sm"
            onClick={onCancel}
            disabled={loading}
          >
            {cancelLabel ?? t("common.cancel", "Cancel")}
          </button>
          <button
            type="button"
            className="dash-btn text-sm"
            style={danger ? { background: "var(--red)", color: "#fff" } : undefined}
            onClick={onConfirm}
            disabled={loading}
          >
            {loading
              ? t("common.deleting", "Deleting…")
              : (confirmLabel ?? t("common.delete", "Delete"))}
          </button>
        </div>
      </div>
    </div>
  );
};

ConfirmModal.propTypes = {
  open: PropTypes.bool.isRequired,
  title: PropTypes.string.isRequired,
  message: PropTypes.node,
  confirmLabel: PropTypes.string,
  cancelLabel: PropTypes.string,
  loading: PropTypes.bool,
  danger: PropTypes.bool,
  onConfirm: PropTypes.func.isRequired,
  onCancel: PropTypes.func.isRequired,
};

export default ConfirmModal;
