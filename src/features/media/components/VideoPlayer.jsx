import { useEffect, useRef, useState } from "react";
import PropTypes from "prop-types";
import Hls from "hls.js";
import { useTranslation } from "react-i18next";
import { fetchHlsPackage, hlsPackageToBlobUrl } from "../api/mediaApi";

/**
 * Reproductor de video HLS protegido. Al montarse pide el paquete HLS
 * autofirmado del backend (mediaAssetHlsPackage), lo convierte en una blob URL
 * (con los segmentos .ts firmados por CloudFront) y lo carga en un <video> vía
 * hls.js. En Safari, que reproduce HLS de forma nativa, se usa la blob URL
 * directamente. El MP4 original nunca se expone: solo se sirven los segmentos
 * firmados y las URLs expiran a las ~2h.
 *
 * El paquete solo se pide cuando el usuario pulsa play (carga diferida), para
 * no firmar ni descargar manifests de videos que nadie va a ver.
 */
const VideoPlayer = ({ assetId, poster, autoStart = false }) => {
  const { t } = useTranslation();
  const videoRef = useRef(null);
  const hlsRef = useRef(null);
  const revokeRef = useRef(null);
  const [started, setStarted] = useState(autoStart);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  // Calidad: niveles disponibles (ABR) y nivel seleccionado (-1 = Auto).
  const [levels, setLevels] = useState([]);
  const [currentLevel, setCurrentLevel] = useState(-1);
  const [autoLevel, setAutoLevel] = useState(-1); // nivel real elegido por ABR en modo Auto

  useEffect(() => {
    if (!started) return undefined;
    let cancelled = false;
    const video = videoRef.current;

    const cleanup = () => {
      if (hlsRef.current) {
        hlsRef.current.destroy();
        hlsRef.current = null;
      }
      if (revokeRef.current) {
        revokeRef.current();
        revokeRef.current = null;
      }
    };

    const run = async () => {
      setLoading(true);
      setError(null);
      try {
        const pkg = await fetchHlsPackage(assetId);
        if (cancelled) return;
        const { url, revoke } = hlsPackageToBlobUrl(pkg);
        revokeRef.current = revoke;

        if (Hls.isSupported()) {
          const hls = new Hls({ enableWorker: true });
          hlsRef.current = hls;
          hls.loadSource(url);
          hls.attachMedia(video);
          hls.on(Hls.Events.MANIFEST_PARSED, (_evt, data) => {
            if (cancelled) return;
            // Expone las renditions (ordenadas de mayor a menor) para el selector.
            const parsed = (data.levels || []).map((lvl, idx) => ({
              index: idx,
              height: lvl.height || 0,
              label: lvl.height ? `${lvl.height}p` : `#${idx + 1}`,
            }));
            setLevels(parsed);
            setCurrentLevel(hls.currentLevel); // -1 (Auto) por defecto
            video.play().catch(() => {});
          });
          // Refleja qué rendition suena realmente mientras está en Auto.
          hls.on(Hls.Events.LEVEL_SWITCHED, (_evt, data) => {
            if (!cancelled) setAutoLevel(data.level);
          });
          hls.on(Hls.Events.ERROR, (_evt, data) => {
            if (data.fatal && !cancelled) {
              setError(t("player.media.playbackError", "No se pudo reproducir el video."));
            }
          });
        } else if (video.canPlayType("application/vnd.apple.mpegurl")) {
          // Safari / iOS: HLS nativo.
          video.src = url;
          video.addEventListener("loadedmetadata", () => {
            if (!cancelled) video.play().catch(() => {});
          });
        } else {
          setError(t("player.media.unsupported", "Tu navegador no soporta la reproducción HLS."));
        }
      } catch (err) {
        if (!cancelled) {
          setError(err?.message || t("player.media.playbackError", "No se pudo reproducir el video."));
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    run();
    return () => {
      cancelled = true;
      cleanup();
    };
  }, [started, assetId, t]);

  // Cambia la calidad: -1 = Auto (ABR), o un índice de rendition concreto.
  const changeQuality = (value) => {
    const level = Number(value);
    setCurrentLevel(level);
    if (hlsRef.current) hlsRef.current.currentLevel = level;
  };

  const showQualityMenu = started && !loading && !error && levels.length > 1;

  return (
    <div
      style={{
        position: "relative",
        width: "100%",
        aspectRatio: "16/9",
        borderRadius: 8,
        overflow: "hidden",
        background: "#000",
        border: "1px solid var(--tile-border)",
      }}
    >
      <video
        ref={videoRef}
        poster={poster}
        controls={started}
        playsInline
        style={{ width: "100%", height: "100%", objectFit: "contain", background: "#000" }}
      />

      {showQualityMenu && (
        <select
          value={currentLevel}
          onChange={(e) => changeQuality(e.target.value)}
          aria-label={t("player.media.quality", "Calidad")}
          style={{
            position: "absolute",
            top: 8,
            right: 8,
            zIndex: 2,
            fontSize: 12,
            padding: "2px 6px",
            borderRadius: 6,
            background: "rgba(0,0,0,0.65)",
            color: "#fff",
            border: "1px solid rgba(255,255,255,0.3)",
            cursor: "pointer",
          }}
        >
          <option value={-1}>
            {t("player.media.auto", "Auto")}
            {currentLevel === -1 && autoLevel >= 0 && levels[autoLevel]
              ? ` (${levels[autoLevel].label})`
              : ""}
          </option>
          {levels.map((lvl) => (
            <option key={lvl.index} value={lvl.index}>
              {lvl.label}
            </option>
          ))}
        </select>
      )}

      {!started && (
        <button
          type="button"
          onClick={() => setStarted(true)}
          aria-label={t("player.media.play", "Reproducir")}
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            background: "rgba(0,0,0,0.35)",
            border: "none",
            cursor: "pointer",
            color: "#fff",
            fontSize: 40,
          }}
        >
          ▶
        </button>
      )}

      {started && loading && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            background: "rgba(0,0,0,0.5)",
            color: "#fff",
            fontSize: 13,
          }}
        >
          {t("common.loading", "Loading…")}
        </div>
      )}

      {error && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 12,
            background: "rgba(0,0,0,0.6)",
            color: "#ff9a9a",
            fontSize: 12,
            textAlign: "center",
          }}
        >
          {error}
        </div>
      )}
    </div>
  );
};

VideoPlayer.propTypes = {
  assetId: PropTypes.string.isRequired,
  poster: PropTypes.string,
  autoStart: PropTypes.bool,
};

export default VideoPlayer;
