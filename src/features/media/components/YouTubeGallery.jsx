import { useState } from "react";
import PropTypes from "prop-types";
import { useTranslation } from "react-i18next";
import { VIDEO_CHANNELS, youtubeEmbed, youtubeThumb } from "../data/youtubeVideos";

const videoShape = PropTypes.shape({ id: PropTypes.string.isRequired, title: PropTypes.string.isRequired, channel: PropTypes.string, published: PropTypes.string });

/** Reproductor de YouTube insertado (dominio sin cookies), 16:9. */
export const YouTubePlayer = ({ video, autoplay = false }) => (
  <div className="yt-frame">
    <iframe
      src={`${youtubeEmbed(video.id)}${autoplay ? "&autoplay=1" : ""}`}
      title={video.title}
      loading="lazy"
      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
      allowFullScreen
    />
  </div>
);
YouTubePlayer.propTypes = { video: videoShape.isRequired, autoplay: PropTypes.bool };

/**
 * Galería de vídeos reales: el elegido arriba, en el reproductor, y debajo las
 * miniaturas con su título, canal y fecha. Al pulsar una, se reproduce arriba.
 * Empieza por el último resumen de partido, si lo hay.
 */
const YouTubeGallery = ({ videos, limit = 12 }) => {
  const { t, i18n } = useTranslation();
  const [current, setCurrent] = useState(null);
  const [shown, setShown] = useState(limit);
  if (!videos.length) return null;
  const playing = current ?? videos.find((v) => v.highlights) ?? videos[0];
  const date = (v) => new Date(v.published).toLocaleDateString(i18n.language, { day: "numeric", month: "short", year: "numeric" });
  return (
    <div style={{ display: "grid", gap: 14 }}>
      <div className="yt-main">
        <YouTubePlayer video={playing} autoplay={Boolean(current)} />
        <div style={{ marginTop: 8, fontWeight: 800 }}>{playing.title}</div>
        <div style={{ fontSize: "var(--fs-sm)", color: "var(--text3)" }}>{VIDEO_CHANNELS[playing.channel]?.name} · {date(playing)}</div>
      </div>
      <div className="yt-grid">
        {videos.slice(0, shown).map((v) => (
          <button key={v.id} type="button" className={`yt-card${v.id === playing.id ? " on" : ""}`} aria-pressed={v.id === playing.id} onClick={() => setCurrent(v)}>
            <span className="yt-thumb">
              <img src={youtubeThumb(v.id)} alt="" loading="lazy" />
              <span className="yt-play" aria-hidden="true">▶</span>
            </span>
            <span className="yt-title">{v.title}</span>
            <span className="yt-meta">{VIDEO_CHANNELS[v.channel]?.name} · {date(v)}</span>
          </button>
        ))}
      </div>
      {videos.length > shown && (
        <div style={{ textAlign: "center" }}>
          <button type="button" className="dash-btn dash-btn-o" onClick={() => setShown((n) => n + limit)}>{t("abroadHub.more", "Show more")} ({videos.length - shown})</button>
        </div>
      )}
    </div>
  );
};
YouTubeGallery.propTypes = { videos: PropTypes.arrayOf(videoShape).isRequired, limit: PropTypes.number };

export default YouTubeGallery;
