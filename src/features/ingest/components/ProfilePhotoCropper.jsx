import { useCallback, useEffect, useState } from "react";
import PropTypes from "prop-types";
import { useTranslation } from "react-i18next";
import Cropper from "react-easy-crop";
import { getCroppedDataUrl } from "../utils/profilePhotoCrop";

/**
 * Modal de recorte para la foto de perfil de un jugador (PLAYER_CV).
 * Al confirmar devuelve `{ key, dataUrl }`: `key` es la clave S3 original de la
 * imagen elegida (para que el backend sepa qué página se usó) y `dataUrl` es el
 * JPEG ya recortado que el backend subirá a `players/<id>/avatar`.
 */
const ProfilePhotoCropper = ({ imageUrl, imageKey, onApply, onCancel }) => {
  const { t } = useTranslation();
  const [source, setSource] = useState(null);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1.4);
  const [pixels, setPixels] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  /* Descargamos la presigned URL a un Blob para trabajar con un object URL
     local (así el canvas nunca queda contaminado por CORS). Si fetch falla,
     caemos a la URL original, que el bucket sirve con CORS `*`. */
  useEffect(() => {
    let objectUrl = null;
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(imageUrl);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const blob = await res.blob();
        if (cancelled) return;
        objectUrl = URL.createObjectURL(blob);
        setSource(objectUrl);
      } catch {
        /* La URL presigned pudo expirar: mostramos un mensaje accionable en vez
           de un error críptico al intentar dibujar en el canvas. */
        if (!cancelled) {
          setSource(imageUrl);
          setError(
            t(
              "ingest.cropImageExpired",
              "La imagen ya no está disponible (enlace caducado). Cierra este recorte, recarga la página y vuelve a intentarlo.",
            ),
          );
        }
      }
    })();
    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [imageUrl, t]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape" && !busy) onCancel?.();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [busy, onCancel]);

  const onCropComplete = useCallback((_area, croppedAreaPixels) => {
    setPixels(croppedAreaPixels);
  }, []);

  const handleApply = async () => {
    if (!source || !pixels || error) return;
    setBusy(true);
    setError(null);
    try {
      const dataUrl = await getCroppedDataUrl(source, pixels);
      onApply?.({ key: imageKey, dataUrl });
    } catch (err) {
      setError(err.message || t("ingest.cropFailed", "No se pudo recortar la imagen."));
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center"
      style={{ background: "rgba(0,0,0,.6)" }}
      onMouseDown={(e) => { if (e.target === e.currentTarget && !busy) onCancel?.(); }}
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t("ingest.cropProfilePhoto", "Crop profile photo")}
        className="w-full max-w-4xl rounded-lg p-5"
        style={{ background: "var(--card1, #1e1e2e)", border: "1px solid var(--border)" }}
      >
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-base font-semibold" style={{ color: "var(--text1)" }}>
            {t("ingest.cropProfilePhoto", "Crop profile photo")}
          </h3>
          <button type="button" className="dash-btn dash-btn-o text-xs" onClick={onCancel} disabled={busy}>
            {t("common.cancel", "Cancel")}
          </button>
        </div>

        <div
          className="relative w-full rounded overflow-hidden"
          style={{ height: "min(70vh, 620px)", background: "#000" }}
        >
          {source ? (
            <Cropper
              image={source}
              crop={crop}
              zoom={zoom}
              aspect={1}
              cropShape="round"
              showGrid={false}
              onCropChange={setCrop}
              onZoomChange={setZoom}
              onCropComplete={onCropComplete}
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-xs" style={{ color: "#aaa" }}>
              {t("ingest.cropLoading", "Loading image…")}
            </div>
          )}
        </div>

        <div className="flex items-center gap-3 mt-3">
          <label className="text-xs whitespace-nowrap" style={{ color: "var(--text3)" }}>
            {t("ingest.zoom", "Zoom")}
          </label>
          <input
            type="range"
            min={1}
            max={5}
            step={0.05}
            value={zoom}
            onChange={(e) => setZoom(Number(e.target.value))}
            className="w-full"
            aria-label={t("ingest.zoom", "Zoom")}
          />
        </div>

        {error && (
          <p className="mt-2 text-xs" style={{ color: "var(--red)" }}>{error}</p>
        )}

        <div className="flex justify-end mt-4">
          <button type="button" className="dash-btn dash-btn-g text-xs" onClick={handleApply} disabled={!source || !pixels || busy || !!error}>
            {busy
              ? t("ingest.cropping", "Cropping…")
              : t("ingest.useCroppedPhoto", "Use cropped photo")}
          </button>
        </div>
      </div>
    </div>
  );
};

ProfilePhotoCropper.propTypes = {
  imageUrl: PropTypes.string.isRequired,
  imageKey: PropTypes.string.isRequired,
  onApply: PropTypes.func.isRequired,
  onCancel: PropTypes.func.isRequired,
};

export default ProfilePhotoCropper;
