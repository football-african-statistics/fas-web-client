/**
 * Vídeos reales de canales oficiales de YouTube (pnpm data:videos).
 *
 * Lee la lista pública (RSS, sin clave) de cada canal, que da sus 15 últimos
 * vídeos, comprueba con oEmbed que el canal permite insertarlos en otras webs,
 * y saca del título los equipos, el marcador y la competición cuando los trae
 * ("Morocco 6-0 Egypt | Match Highlights | …", "Match Highlights | Kaizer Chiefs
 * vs. Stellenbosch FC | 2026/27 Betway Premiership"). Acumula: cada ejecución
 * añade los vídeos nuevos al fichero y conserva los anteriores.
 *
 * Canales: solo los enlazados desde la web oficial de la CAF o del club.
 * Salida: src/features/media/data/youtubeVideos.json
 */
import fs from "node:fs";
import path from "node:path";

const OUT = path.resolve("src/features/media/data/youtubeVideos.json");

export const CHANNELS = {
  caf: { id: "UCr5K057x3mHroPHsNk9OiwA", name: "CAF TV", from: "https://www.cafonline.com/" },
  "kaizer-chiefs": { id: "UCLpJIBNkeTPkcxjJhp-ltkA", name: "Kaizer Chiefs", club: { iso: "ZA", name: "Kaizer Chiefs" }, from: "https://www.kaizerchiefs.com/" },
  sundowns: { id: "UCYgR0z_r45jGNWYXKtY-fSQ", name: "Mamelodi Sundowns TV", club: { iso: "ZA", name: "Mamelodi Sundowns" }, from: "https://www.sundownsfc.co.za/" },
  "al-ahly": { id: "UCA86pBGxVPZGrTeTecOtjew", name: "Al Ahly SC", club: { iso: "EG", name: "Al Ahly" }, from: "https://www.alahlyegypt.com/" },
};

const UA = { "User-Agent": "Mozilla/5.0 (FAS-web-client video index)" };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const decode = (s) => s.replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">");
const tag = (xml, name) => (xml.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`)) ?? [])[1] ?? null;

/** Equipos, marcador, competición y tipo a partir del título. */
export const parseTitle = (title) => {
  const parts = title.split("|").map((x) => x.trim()).filter(Boolean);
  const highlights = /highlights|ملخص|résumé|resume/i.test(title);
  const out = { highlights, home: null, away: null, hs: null, as: null, competition: null };
  for (const p of parts) {
    const score = p.match(/^(.+?)\s+(\d{1,2})\s*[-–]\s*(\d{1,2})\s+(.+)$/);
    if (score && !out.home) Object.assign(out, { home: score[1].trim(), hs: Number(score[2]), as: Number(score[3]), away: score[4].trim() });
    const vs = p.match(/^(.+?)\s+vs\.?\s+(.+)$/i);
    if (vs && !out.home) Object.assign(out, { home: vs[1].trim(), away: vs[2].trim() });
  }
  // la competición: el tramo que sigue a "Match Highlights" (o el último tramo con año)
  const hi = parts.findIndex((p) => /highlights/i.test(p));
  const after = parts.slice(hi >= 0 ? hi + 1 : 1).filter((p) => !/\s+vs\.?\s+|\d\s*[-–]\s*\d/i.test(p) && /[A-Za-z]/.test(p) && !/[؀-ۿ]/.test(p));
  out.competition = after.find((p) => /\d{4}|league|cup|afcon|chan|premiership|botola|champions/i.test(p)) ?? null;
  return out;
};

const embeddable = async (id) => {
  const r = await fetch(`https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${id}&format=json`, { headers: UA });
  return r.ok;
};

const main = async () => {
  const prev = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, "utf8")) : { videos: [] };
  const byId = new Map(prev.videos.map((v) => [v.id, v]));
  let added = 0;
  for (const [key, ch] of Object.entries(CHANNELS)) {
    const xml = await (await fetch(`https://www.youtube.com/feeds/videos.xml?channel_id=${ch.id}`, { headers: UA })).text();
    const entries = xml.split("<entry>").slice(1);
    let n = 0;
    for (const e of entries) {
      const id = tag(e, "yt:videoId");
      if (!id || byId.has(id)) continue;
      if (!(await embeddable(id))) { console.log(`  ${key}: ${id} no se puede insertar, se omite`); continue; }
      const title = decode(tag(e, "title") ?? "");
      byId.set(id, { id, channel: key, title, published: tag(e, "published"), ...parseTitle(title) });
      n++; added++;
      await sleep(150);
    }
    console.log(`${ch.name}: ${entries.length} en la lista, ${n} nuevos`);
    await sleep(500);
  }
  const videos = [...byId.values()].sort((a, b) => b.published.localeCompare(a.published));
  const channels = Object.fromEntries(Object.entries(CHANNELS).map(([k, c]) => [k, { name: c.name, ...(c.club ? { club: c.club } : {}) }]));
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, `${JSON.stringify({ updated: new Date().toISOString().slice(0, 10), channels, videos }, null, 1)}\n`);
  console.log(`\n${added} vídeos nuevos · ${videos.length} en total → ${path.relative(process.cwd(), OUT)}`);
};

if (import.meta.url === `file:///${process.argv[1].replace(/\\/g, "/")}`) main();
