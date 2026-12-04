import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import PageHero from "../../../components/molecules/PageHero";
import TabBar from "../../../components/molecules/TabBar";
import { Card, CardHead } from "../../../components/atoms/Card";
import { formatDayMonthYear } from "../../../lib/dateTime";
import { newsText, newsImage } from "../../news/components/newsText";
import { fascastEpisodes } from "../data/episodes";

/** Portada de un episodio: marca FASCAST, número y la imagen del tema principal. */
const Cover = ({ ep, size = "lg" }) => {
  const img = newsImage(ep.main);
  return (
    <span className={`fascast-cover fascast-cover-${size}`} aria-hidden="true">
      <span className="fascast-cover-brand">FAS<b>CAST</b></span>
      {img && <img src={img} alt="" loading="lazy" />}
      <span className="fascast-cover-ep">EP. {ep.number}</span>
    </span>
  );
};

/**
 * FASCAST (`/fascast`), el podcast de FAS, con el diseño de FAS TV: pestañas por
 * temporada (`?tab=`), el episodio elegido (`?ep=`) a la izquierda con su
 * reproductor y sus temas (enlazan a las noticias), y la lista a la derecha.
 * Los episodios comentan las noticias reales de cada semana (data/episodes.js).
 */
const FascastPage = () => {
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  const [params, setParams] = useSearchParams();
  const [soon, setSoon] = useState(false);
  const all = fascastEpisodes();
  const seasons = [...new Set(all.map((e) => e.season))];
  const tabs = [{ id: "all", label: t("fascast.allSeasons", "All seasons"), icon: "🎙️" }, ...seasons.map((s) => ({ id: s, label: t("fascast.season", { season: s, defaultValue: "Season {{season}}" }) }))];
  const tab = tabs.some((x) => x.id === params.get("tab")) ? params.get("tab") : "all";
  const list = tab === "all" ? all : all.filter((e) => e.season === tab);
  const playing = list.find((e) => String(e.number) === params.get("ep")) ?? list[0] ?? null;
  const title = (ep) => newsText(ep.main, t, lang).title;
  const meta = (ep) => `${t("fascast.episode", { n: ep.number, defaultValue: "Episode {{n}}" })} · ${formatDayMonthYear(ep.date)} · ${t("fascast.minutes", { n: ep.minutes, defaultValue: "{{n}} min" })}`;

  const choose = (ep) => {
    const p = new URLSearchParams(params);
    p.set("ep", String(ep.number));
    setParams(p, { replace: true });
    setSoon(false);
  };

  return (
    <div>
      <PageHero
        style={{ background: "var(--bg2)" }}
        eyebrow={t("fascast.eyebrow", "The FAS podcast")}
        title="🎙️ FASCAST"
        subtitle={t("fascast.sub", "Every week the FAS team talks through the results, champions and league leaders of African football.")}
      />
      <div className="wrap">
        <TabBar tabs={tabs} active={tab} />
        {playing ? (
          <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) 340px", gap: 16, alignItems: "start" }} className="fastv-grid">
            <Card>
              <div className="fascast-player">
                <Cover ep={playing} />
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div className="fascast-kicker">{meta(playing)}</div>
                  <h2 className="fascast-title">{title(playing)}</h2>
                  <p className="fascast-desc">{t("fascast.desc", "The FAS team reviews the week in African football: the stories below, with data from FAS.")}</p>
                  {playing.audioUrl ? (
                    <audio controls preload="none" src={playing.audioUrl} style={{ width: "100%" }} />
                  ) : (
                    <>
                      <div className="fascast-bar">
                        <button type="button" className="fascast-play" aria-label={t("fascast.play", "Play")} onClick={() => setSoon(true)}>▶</button>
                        <span className="fascast-track"><span /></span>
                        <span className="fascast-time">0:00 / {playing.minutes}:00</span>
                      </div>
                      {soon && <div role="status" className="fascast-soon">{t("fascast.soon", "This episode's audio will be available soon.")}</div>}
                    </>
                  )}
                </div>
              </div>
              <div style={{ padding: "4px 16px 16px" }}>
                <div className="fascast-topics-head">{t("fascast.topics", "In this episode")}</div>
                <ol className="fascast-topics">
                  {playing.topics.map((n) => (
                    <li key={n.id}><Link to={`/news/${n.id}`}>{newsText(n, t, lang).title}</Link></li>
                  ))}
                </ol>
              </div>
            </Card>
            <Card>
              <CardHead title={t("fascast.episodes", "Episodes")} />
              <div className="fastv-list">
                {list.map((ep) => (
                  <button key={ep.id} type="button" aria-pressed={ep.id === playing.id} className={`fastv-item${ep.id === playing.id ? " on" : ""}`} onClick={() => choose(ep)}>
                    <Cover ep={ep} size="sm" />
                    <span style={{ minWidth: 0 }}>
                      <span className="fastv-title">{title(ep)}</span>
                      <span className="fastv-meta">{meta(ep)}</span>
                    </span>
                  </button>
                ))}
              </div>
            </Card>
          </div>
        ) : <div className="dash-empty">{t("fascast.none", "No episodes yet.")}</div>}
      </div>
    </div>
  );
};

export default FascastPage;
