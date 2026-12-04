import { useState } from "react";
import { useTranslation } from "react-i18next";
import PageHero from "../../../components/molecules/PageHero";
import { Card, CardHead } from "../../../components/atoms/Card";
import { YouTubePlayer } from "../../media/components/YouTubeGallery";
import { useUrlParams } from "../../../lib/useUrlParams";
import { VIDEOS, VIDEO_CHANNELS, youtubeThumb } from "../../media/data/youtubeVideos";

/**
 * FAS-048 — FAS TV: vídeos reales de los canales oficiales de YouTube de la
 * CAF y de los clubes (media/data/youtubeVideos.json, `pnpm data:videos`),
 * insertados con el reproductor de YouTube. Filtro por canal; el elegido se
 * reproduce a la izquierda y la lista sigue a la derecha.
 */
const CHANNEL_PARAM = { channel: "" };

const FasTvPage = () => {
  const { t, i18n } = useTranslation();
  // Canal elegido en la URL (`?channel=`): se conserva al volver.
  const [{ channel }, update] = useUrlParams(CHANNEL_PARAM);
  const [current, setCurrent] = useState(null);
  const list = channel ? VIDEOS.filter((v) => v.channel === channel) : VIDEOS;
  const playing = list.find((v) => v.id === current?.id) ?? list[0] ?? null;
  const date = (v) => new Date(v.published).toLocaleDateString(i18n.language, { day: "numeric", month: "short", year: "numeric" });
  const channels = Object.entries(VIDEO_CHANNELS).filter(([k]) => VIDEOS.some((v) => v.channel === k));

  return (
    <div>
      <PageHero
        style={{ background: "var(--bg2)" }}
        eyebrow={t("fastv.eyebrow", "FAS TV")}
        title="📺 FAS TV"
        subtitle={t("fastv.subReal", "Highlights and videos from the official channels of CAF and African clubs.")}
      />
      <div className="wrap">
        <div role="tablist" style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 14 }}>
          {[["", t("fastv.allChannels", "All channels")], ...channels.map(([k, c]) => [k, c.name])].map(([k, label]) => (
            <button key={k || "all"} type="button" role="tab" aria-selected={channel === k} className={`dash-btn ${channel === k ? "dash-btn-g" : "dash-btn-o"}`} onClick={() => { update({ channel: k }); setCurrent(null); }}>
              {label}
            </button>
          ))}
        </div>
        {playing ? (
          <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) 340px", gap: 16, alignItems: "start" }} className="fastv-grid">
            <Card>
              <YouTubePlayer video={playing} autoplay={Boolean(current)} />
              <div style={{ padding: "14px 16px" }}>
                <div style={{ fontFamily: "var(--head)", fontSize: 20, fontWeight: 800 }}>{playing.title}</div>
                <div style={{ fontSize: 12, color: "var(--text3)", marginTop: 4 }}>{VIDEO_CHANNELS[playing.channel]?.name} · {date(playing)}</div>
              </div>
            </Card>
            <Card>
              <CardHead title={t("fastv.upNext", "Up next")} />
              <div className="fastv-list">
                {list.map((v) => (
                  <button key={v.id} type="button" aria-pressed={v.id === playing.id} className={`fastv-item${v.id === playing.id ? " on" : ""}`} onClick={() => setCurrent(v)}>
                    <span className="fastv-thumb"><img src={youtubeThumb(v.id)} alt="" loading="lazy" /></span>
                    <span style={{ minWidth: 0 }}>
                      <span className="fastv-title">{v.title}</span>
                      <span className="fastv-meta">{VIDEO_CHANNELS[v.channel]?.name} · {date(v)}</span>
                    </span>
                  </button>
                ))}
              </div>
            </Card>
          </div>
        ) : <div className="dash-empty">{t("fastv.none", "No videos yet.")}</div>}
      </div>
    </div>
  );
};

export default FasTvPage;
