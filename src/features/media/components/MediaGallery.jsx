import { useState, useEffect } from "react";
import PropTypes from "prop-types";
import { useTranslation } from "react-i18next";
import { Card, CardHead, CardBody } from "../../../components/atoms/Card";
import Badge from "../../../components/atoms/Badge";
import { fetchMediaAssets } from "../api/mediaApi";
import VideoModal from "./VideoModal";
import { useMediaStatus } from "../hooks/useMediaStatus";
import Icon from "../../../components/atoms/Icon";

/** 125 → "2:05"; 3725 → "1:02:05". */
const formatDuration = (secs) => {
  const s = Math.round(secs);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const ss = String(s % 60).padStart(2, "0");
  return h > 0 ? `${h}:${String(m).padStart(2, "0")}:${ss}` : `${m}:${ss}`;
};

/**
 * Galería pública de media de una entidad (jugador, club, …). Lista los assets
 * del backend (ownerType + ownerId) y muestra imágenes con su URL firmada y los
 * videos como tarjetas (la reproducción protegida HLS se gestiona aparte con
 * mediaAssetPlaybackTicket). Solo muestra assets aprobados por defecto.
 */
const MediaGallery = ({ ownerType, ownerId, title, statusFilter = "APPROVED", hideWhenEmpty = false }) => {
  const { t } = useTranslation();
  const [assets, setAssets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeVideo, setActiveVideo] = useState(null);
  const [reloadToken, setReloadToken] = useState(0);

  useEffect(() => {
    if (!ownerId) return undefined;
    let active = true;
    const controller = new AbortController();
    const run = async () => {
      setLoading(true);
      try {
        const res = await fetchMediaAssets({
          ownerType,
          ownerId,
          status: statusFilter || undefined,
          signal: controller.signal,
        });
        if (active) setAssets(res?.items ?? []);
      } catch {
        if (active) setAssets([]);
      } finally {
        if (active) setLoading(false);
      }
    };
    run();
    return () => {
      active = false;
      controller.abort();
    };
  }, [ownerType, ownerId, statusFilter, reloadToken]);

  // Tiempo real (WebSocket): refresca cuando el backend emite un cambio de
  // estado de algún asset de esta entidad (p.ej. un video llega a READY).
  useMediaStatus({
    ownerType,
    ownerId,
    enabled: !!ownerId,
    onChange: () => setReloadToken((n) => n + 1),
  });

  // Fallback sin WebSocket: auto-refresco mientras algún video transcodifique,
  // para que el reproductor aparezca solo al llegar a READY.
  useEffect(() => {
    const transitioning = assets.some(
      (a) => a.kind === "VIDEO" && ["UPLOADED", "TRANSCODING"].includes(a.transcodeStatus),
    );
    if (!transitioning) return undefined;
    const id = setInterval(() => setReloadToken((n) => n + 1), 10000);
    return () => clearInterval(id);
  }, [assets]);

  const videos = assets.filter((a) => a.kind === "VIDEO");
  const images = assets.filter((a) => a.kind === "IMAGE");

  // En fichas con muchas tarjetas, sin media no se muestra nada (ni "cargando").
  if (hideWhenEmpty && (!ownerId || assets.length === 0)) return null;

  return (
    <Card>
      <CardHead
        title={title ?? `🎬 ${t("player.media.title", "Media")}`}
        right={<Badge variant="green">{assets.length}</Badge>}
      />
      <CardBody>
        {loading ? (
          <div className="dash-empty">{t("common.loading", "Loading…")}</div>
        ) : assets.length === 0 ? (
          <div className="dash-empty">{t("player.media.empty", "No media yet.")}</div>
        ) : (
          <div style={{ display: "grid", gap: 16 }}>
            {videos.length > 0 && (
              <div>
                <div style={{ fontSize: 12, fontWeight: 700, color: "var(--text3)", marginBottom: 8 }}>
                  <Icon name="video" size={14} /> {t("player.media.videos", "Videos")}
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(210px,1fr))", gap: 12 }}>
                  {videos.map((v, i) => {
                    const isReady = v.transcodeStatus === "READY";
                    const label = v.caption || `${t("player.media.video", "Video")} ${i + 1}`;
                    return (
                      <div key={v.id} style={{ display: "grid", gap: 6 }}>
                        {isReady ? (
                          <button
                            type="button"
                            onClick={() => setActiveVideo({ ...v, label })}
                            aria-label={t("player.media.play", "Reproducir")}
                            style={{
                              position: "relative", aspectRatio: "16/9", borderRadius: 8,
                              background: "#000", border: "1px solid var(--tile-border)",
                              cursor: "pointer", padding: 0, overflow: "hidden",
                            }}
                          >
                            <span style={{
                              position: "absolute", inset: 0, display: "flex", alignItems: "center",
                              justifyContent: "center", color: "#fff", fontSize: 34,
                              background: "rgba(0,0,0,0.25)",
                            }}><Icon name="play" size={34} /></span>
                          </button>
                        ) : (
                          <div style={{
                            aspectRatio: "16/9", borderRadius: 8, background: "var(--card2)",
                            border: "1px solid var(--tile-border)", display: "flex", alignItems: "center",
                            justifyContent: "center", flexDirection: "column", gap: 6, fontSize: 28,
                            color: "var(--text3)",
                          }}>
                            <Icon name="timer" size={28} />
                            <span style={{ fontSize: 11, fontWeight: 700 }}>
                              {t("player.media.processing", "Processing")}
                            </span>
                          </div>
                        )}
                        <span style={{ fontSize: 12, fontWeight: 700 }}>
                          {label}
                          {v.durationSeconds > 0 && (
                            <span style={{ color: "var(--text3)", fontWeight: 600 }}> · {formatDuration(v.durationSeconds)}</span>
                          )}
                        </span>
                        {v.transcodeStatus && !isReady && (
                          <Badge variant="gold">{t("player.media.processing", "Processing")}</Badge>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {images.length > 0 && (
              <div>
                <div style={{ fontSize: 12, fontWeight: 700, color: "var(--text3)", marginBottom: 8 }}>
                  <Icon name="camera" size={14} /> {t("player.media.photos", "Photos")}
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(150px,1fr))", gap: 12 }}>
                  {images.map((img) => (
                    <figure key={img.id} style={{ margin: 0 }}>
                      <div style={{ aspectRatio: "3/4", borderRadius: 8, overflow: "hidden", border: "1px solid var(--tile-border)" }}>
                        {img.url
                          ? <img src={img.url} alt={img.caption || img.originalFilename} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                          : <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "var(--card2)" }}><Icon name="image" size={28} /></div>}
                      </div>
                      {img.caption && <figcaption style={{ fontSize: 12, fontWeight: 700, marginTop: 4 }}>{img.caption}</figcaption>}
                    </figure>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </CardBody>

      <VideoModal
        open={!!activeVideo}
        assetId={activeVideo?.id}
        title={activeVideo?.label}
        onClose={() => setActiveVideo(null)}
      />
    </Card>
  );
};

MediaGallery.propTypes = {
  ownerType: PropTypes.string.isRequired,
  ownerId: PropTypes.string,
  title: PropTypes.string,
  statusFilter: PropTypes.string,
  /** No pinta la tarjeta si la entidad no tiene media (o aún no hay ownerId). */
  hideWhenEmpty: PropTypes.bool,
};

export default MediaGallery;
