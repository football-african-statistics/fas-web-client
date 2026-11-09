// Datos reales de los jugadores de las plantillas de los clubes de liga que
// tienen artículo en Wikipedia (enlazados desde la tabla de plantilla del club):
// infobox "football biography" → nacimiento, lugar, altura, posición,
// trayectoria por clubes (años, partidos, goles) y selección.
// Requiere las cachés de scripts/club-squads y scripts/club-identity.
// Salida: src/features/player/data/leaguePlayers.json
//   { ISO: { clubSlug: { playerSlug: { wiki, born?, birthPlace?, height?, position?,
//     clubs?: [[club, desde, hasta, partidos, goles]], national?: [[selección, desde, hasta, partidos, goles]] } } } }
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL, fileURLToPath } from "node:url";

const ROOT = process.argv[2] ?? process.cwd();
const CACHE = path.join(path.dirname(fileURLToPath(import.meta.url)), ".cache");
fs.mkdirSync(CACHE, { recursive: true });
const { clubSlug } = await import(pathToFileURL(path.join(ROOT, "src/features/country/data/countryLeagues.js")).href);
const squads = JSON.parse(fs.readFileSync(path.join(ROOT, "scripts/club-squads/.cache/squads.json"), "utf8"));
const pages = JSON.parse(fs.readFileSync(path.join(ROOT, "scripts/club-identity/.cache/clubs.json"), "utf8"));
const UA = { "User-Agent": "FAS-web-client data import (contact: vizmar.vizcaino@gmail.com)" };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const wp = async (p) => {
  for (let i = 0; i < 5; i++) {
    const r = await fetch("https://en.wikipedia.org/w/api.php?" + new URLSearchParams({ format: "json", formatversion: "2", ...p }), { headers: UA }).catch(() => null);
    if (r?.ok) return r.json();
    await sleep(2000 * (i + 1));
  }
  throw new Error("api");
};
const chunks = (arr, n = 50) => Array.from({ length: Math.ceil(arr.length / n) }, (_, i) => arr.slice(i * n, i * n + n));
const slug = (s) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const plain = (s) => String(s ?? "")
  .replace(/<!--[\s\S]*?-->/g, "").replace(/<ref[^>]*\/>/gi, "").replace(/<ref[\s\S]*?<\/ref>/gi, "")
  .replace(/\{\{\s*(?:nowrap|small)\s*\|([^{}]*)\}\}/gi, "$1")
  .replace(/\[\[(?:[^|\]]*\|)?([^\]]*)\]\]/g, "$1").replace(/\{\{[^{}]*\}\}/g, "").replace(/'''?|→|\(loan\)/g, "")
  .replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
const field = (wt, name) => wt.match(new RegExp("\\|\\s*" + name + "\\s*=\\s*([^\\n]*)", "i"))?.[1] ?? null;

/* 1) jugadores enlazados desde las tablas de plantilla: nombre mostrado → artículo */
const links = {};
for (const [key, v] of Object.entries(squads)) {
  if (!v?.squad?.length) continue;
  const title = decodeURIComponent(v.wiki.split("/wiki/")[1]).replace(/_/g, " ");
  const wt = pages[title]?.wt ?? "";
  const names = new Set(v.squad.map((p) => p.name));
  for (const m of wt.matchAll(/\{\{\s*(?:Fs player|Football squad player|fs player2?)\s*\|([^{}]*(?:\{\{[^{}]*\}\}[^{}]*)*)\}\}/gi)) {
    const n = m[1].match(/\|\s*name\s*=\s*\[\[([^|\]]+)(?:\|([^\]]+))?\]\]/i);
    if (!n) continue;
    const shown = plain(n[2] ?? n[1]);
    if (names.has(shown)) links[`${key}|${shown}`] = n[1].trim();
  }
}

/* 2) wikitexto de los artículos */
const cacheFile = path.join(CACHE, "articles.json");
const articles = fs.existsSync(cacheFile) ? JSON.parse(fs.readFileSync(cacheFile, "utf8")) : {};
const todo = [...new Set(Object.values(links))].filter((t) => !(t in articles));
for (const batch of chunks(todo)) {
  const j = await wp({ action: "query", prop: "revisions", rvprop: "content", rvslots: "main", redirects: "1", titles: batch.join("|") });
  const back = {};
  for (const r of [...(j.query.normalized ?? []), ...(j.query.redirects ?? [])]) back[r.to] = [...(back[r.to] ?? []), r.from];
  for (const p of j.query.pages) {
    const wt = p.missing ? "" : p.revisions?.[0]?.slots?.main?.content ?? "";
    articles[p.title] = { title: p.title, wt };
    for (const a of back[p.title] ?? []) { articles[a] = articles[p.title]; for (const b of back[a] ?? []) articles[b] = articles[p.title]; }
  }
  for (const t of batch) articles[t] ??= { title: t, wt: "" };
  await sleep(200);
}
fs.writeFileSync(cacheFile, JSON.stringify(articles));

/* 3) infobox → datos */
const yearsOf = (s) => {
  const t = plain(s);
  const m = t.match(/(\d{4})\s*(?:[–-]\s*(\d{4})?)?/);
  if (!m) return [null, null];
  return [Number(m[1]), m[2] ? Number(m[2]) : /[–-]\s*$/.test(t) ? null : Number(m[1])];
};
const num = (s) => { const m = plain(s).match(/\d+/); return m ? Number(m[0]) : null; };
const career = (wt, kind) => {
  const out = [];
  for (let i = 1; i <= 40; i++) {
    const club = field(wt, `${kind}${i}`);
    if (club == null) { if (i > 3) break; continue; }
    const name = plain(club).split("|")[0];
    if (!name || !/\p{L}/u.test(name)) continue;
    const [from, to] = yearsOf(field(wt, kind === "clubs" ? `years${i}` : `nationalyears${i}`));
    const caps = num(field(wt, kind === "clubs" ? `caps${i}` : `nationalcaps${i}`));
    const goals = num(field(wt, kind === "clubs" ? `goals${i}` : `nationalgoals${i}`));
    out.push([name, from, to, caps, goals]);
  }
  return out;
};
const bornOf = (wt) => {
  const raw = field(wt, "birth_date") ?? "";
  const m = raw.match(/\|\s*(\d{4})\s*\|\s*(\d{1,2})\s*\|\s*(\d{1,2})/);
  if (m) return `${m[1]}-${m[2].padStart(2, "0")}-${m[3].padStart(2, "0")}`;
  const y = raw.match(/\b(19[5-9]\d|20[01]\d)\b/);
  return y ? y[1] : null;
};
const heightOf = (wt) => {
  const raw = field(wt, "height") ?? "";
  const m = raw.match(/(\d[.,]\d{2})\s*\|?\s*m\b/) ?? raw.match(/\b(1[.,]\d{2})\b/);
  if (m) return Math.round(parseFloat(m[1].replace(",", ".")) * 100);
  const cm = raw.match(/\b(1[5-9]\d|20\d)\s*\|?\s*cm/);
  return cm ? Number(cm[1]) : null;
};

const out = {};
const stats = { linked: Object.keys(links).length, withArticle: 0, born: 0, height: 0, clubs: 0 };
for (const [key, title] of Object.entries(links)) {
  const a = articles[title];
  if (!a?.wt || !/\{\{\s*Infobox football biography/i.test(a.wt)) continue;
  const [iso, club, shown] = key.split("|");
  const rec = { wiki: a.title };
  const born = bornOf(a.wt), place = plain(field(a.wt, "birth_place")), height = heightOf(a.wt);
  if (born) { rec.born = born; stats.born++; }
  if (place && place.length < 80) rec.birthPlace = place;
  if (height && height > 150 && height < 210) { rec.height = height; stats.height++; }
  const position = plain(field(a.wt, "position"));
  if (position && position.length < 60) rec.position = position;
  const clubs = career(a.wt, "clubs"), national = career(a.wt, "nationalteam");
  if (clubs.length) { rec.clubs = clubs; stats.clubs++; }
  if (national.length) rec.national = national;
  ((out[iso] ??= {})[clubSlug(club)] ??= {})[slug(shown)] = rec;
  stats.withArticle++;
}
fs.mkdirSync(path.join(ROOT, "src/features/player/data"), { recursive: true });
fs.writeFileSync(path.join(ROOT, "src/features/player/data/leaguePlayers.json"), JSON.stringify(out) + "\n");
console.log(stats);
