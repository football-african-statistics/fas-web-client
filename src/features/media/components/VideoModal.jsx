import { useEffect } from "react";
import PropTypes from "prop-types";
import { useTranslation } from "react-i18next";
import VideoPlayer from "./VideoPlayer";
import Icon from "../../../components/atoms/Icon";

/**
 * Modal mediano para reproducir un video HLS protegido. Monta el VideoPlayer en
 * autoStart (empieza a cargar el paquete firmado en cuanto se abre) dentro de un
 * overlay centrado. Se cierra al pulsar fuera, en la X o con Escape. Al cerrar,
 * desmonta el VideoPlayer, que libera hls.js y las blob URLs.
 */
const VideoModal = ({ open, assetId, title, onClose }) => {
  const { t } = useTranslation();

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape") onClose?.();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center"
      style={{ background: "rgba(0,0,0,.7)" }}
      onClick={onClose}
      role="presentation"
    >
      <div
        className="rounded-lg shadow-xl mx-4"
        style={{
          background: "var(--card1, #1e1e2e)",
          border: "1px solid var(--border)",
          width: "min(1100px, 95vw)",
        }}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={title || t("player.media.video", "Video")}
      >
        <div
          className="flex items-center justify-between px-4 py-3"
          style={{ borderBottom: "1px solid var(--border)" }}
        >
          <span className="text-sm font-semibold" style={{ color: "var(--text1)" }}>
            {title || t("player.media.video", "Video")}
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label={t("common.close", "Close")}
            className="dash-btn dash-btn-o text-sm"
            style={{ lineHeight: 1 }}
          >
            <Icon name="x" size={15} />
          </button>
        </div>
        <div style={{ padding: 12 }}>
          {/* El VideoPlayer ocupa el 100% del ancho del modal con su propio
              aspect-ratio 16:9. Sin aspect-ratio anidado aquí (colapsaba el
              video a miniatura). */}
          <VideoPlayer assetId={assetId} autoStart />
        </div>
      </div>
    </div>
  );
};

VideoModal.propTypes = {
  open: PropTypes.bool.isRequired,
  assetId: PropTypes.string,
  title: PropTypes.string,
  onClose: PropTypes.func.isRequired,
};

export default VideoModal;
