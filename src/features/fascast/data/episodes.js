import { generatedNews } from "../../news/data/generatedNews.js";

/*
 * FASCAST, el podcast de FAS. La API todavía no admite audio (MediaAssetKind:
 * IMAGE | VIDEO | DOCUMENT | OTHER), así que los episodios se arman con los
 * hechos reales que ya tiene la web: cada semana con noticias (campeones,
 * rondas, grupos y líderes de liga; news/data/generatedNews.js) es un episodio
 * que comenta esas noticias. El texto sale de las mismas plantillas traducidas
 * que las noticias. Cuando haya audio en la API, se rellena `audioUrl` y la
 * página lo reproduce sin cambiar el diseño.
 */

/** Primera temporada del podcast (la de 2025-26, que arranca con el CHAN 2024 de agosto de 2025). */
const FIRST_DAY = "2025-08-01";

/** Qué noticia abre el episodio cuando hay varias en la semana. */
const PRIORITY = { champion: 0, round: 1, preview: 2, groups: 3, leader: 4 };

/** Lunes de la semana de una fecha "YYYY-MM-DD". */
const weekOf = (iso) => {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return d.toISOString().slice(0, 10);
};

/** Temporada de fútbol (agosto a julio) de una fecha: "2025-26". */
export const seasonOf = (iso) => {
  const [y, m] = iso.split("-").map(Number);
  const start = m >= 8 ? y : y - 1;
  return `${start}-${String((start + 1) % 100).padStart(2, "0")}`;
};

/** Número determinista a partir de un texto (la duración de un episodio no cambia entre visitas). */
const hash = (s) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

/**
 * Episodios, del más reciente al más antiguo:
 * [{ number, id, date, season, minutes, main (noticia principal), topics (todas sus noticias), audioUrl }]
 */
const build = () => {
  const weeks = new Map();
  for (const n of generatedNews()) {
    if (n.date < FIRST_DAY) continue;
    const w = weekOf(n.date);
    if (!weeks.has(w)) weeks.set(w, []);
    weeks.get(w).push(n);
  }
  const eps = [...weeks.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([week, news], i) => {
      const topics = [...news].sort((a, b) => PRIORITY[a.kind] - PRIORITY[b.kind] || b.date.localeCompare(a.date));
      const date = news.map((n) => n.date).sort().at(-1);
      return {
        number: i + 1,
        id: `ep-${i + 1}`,
        week,
        date,
        season: seasonOf(date),
        minutes: Math.min(75, 28 + (hash(week) % 18) + 6 * (topics.length - 1)),
        main: topics[0],
        topics,
        audioUrl: null,
      };
    });
  return eps.reverse();
};

let cache = null;
export const fascastEpisodes = () => (cache ??= build());
export const episodeByNumber = (n) => fascastEpisodes().find((e) => e.number === Number(n)) ?? null;
