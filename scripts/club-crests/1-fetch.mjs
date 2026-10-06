// Escudos de los clubes de las ligas nacionales desde Wikipedia.
// - Solo artículos validados como club (scripts/club-squads/.cache/squads.json).
// - Fichero del infobox (image/logo/crest/badge) → miniatura PNG de 96 px
//   (Wikipedia renderiza los SVG) en public/crests/<iso>/<club>.png.
// - Metadatos (fichero, licencia, página de origen) en
//   src/features/country/data/clubCrests.json para la atribución.
// Nota: la mayoría son obras no libres subidas a Wikipedia bajo "uso legítimo";
// su uso en FAS fue decidido por el equipo del proyecto (ver CHANGELOG).
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const SQUADS_CACHE = path.resolve("scripts/club-squads/.cache/squads.json");
const { clubSlug } = await import(pathToFileURL(path.resolve("src/features/country/data/countryLeagues.js")).href);
const UA = { "User-Agent": "FAS-web-client data import (contact: vizmar.vizcaino@gmail.com)" };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const api = async (p) => {
  for (let i = 0; i < 4; i++) {
    const r = await fetch("https://en.wikipedia.org/w/api.php?" + new URLSearchParams({ format: "json", formatversion: "2", ...p }), { headers: UA });
    if (r.ok) return r.json();
    await sleep(1500 * (i + 1));
  }
  throw new Error("api");
};

const squads = JSON.parse(fs.readFileSync(SQUADS_CACHE, "utf8"));
// "ISO|Club" → título del artículo (solo clubes validados)
const clubs = Object.entries(squads).filter(([, v]) => v).map(([key, v]) => ({ key, title: decodeURIComponent(v.wiki.split("/wiki/")[1]).replace(/_/g, " ") }));

/* 1) fichero del escudo en el infobox */
const titles = [...new Set(clubs.map((c) => c.title))];
const fileOf = {};
for (let i = 0; i < titles.length; i += 50) {
  const j = await api({ action: "query", prop: "revisions", rvprop: "content", rvslots: "main", titles: titles.slice(i, i + 50).join("|"), redirects: "1" });
  const alias = {}; for (const r of [...(j.query.normalized ?? []), ...(j.query.redirects ?? [])]) alias[r.from] = r.to;
  const byT = Object.fromEntries(j.query.pages.map((p) => [p.title, p.revisions?.[0]?.slots?.main?.content ?? ""]));
  for (const t of titles.slice(i, i + 50)) {
    let f = t; for (let k = 0; k < 3 && alias[f]; k++) f = alias[f];
    const m = (byT[f] ?? "").match(/\|\s*(?:image|logo|crest|badge)\s*=\s*(?:\[\[(?:File|Image):)?([^|\]\n{}<]+\.(?:svg|png|jpe?g|gif))/i);
    if (m) fileOf[t] = m[1].trim().replace(/_/g, " ");
  }
  await sleep(250);
}

/* 2) miniatura, licencia y página de cada fichero */
const files = [...new Set(Object.values(fileOf))];
const info = {};
for (let i = 0; i < files.length; i += 50) {
  const j = await api({
    action: "query", prop: "imageinfo", iiprop: "url|extmetadata", iiurlwidth: "96",
    iiextmetadatafilter: "LicenseShortName|NonFree", titles: files.slice(i, i + 50).map((f) => "File:" + f).join("|"),
  });
  const alias = {}; for (const r of j.query.normalized ?? []) alias[r.to] = r.from;
  for (const p of j.query.pages) {
    const ii = p.imageinfo?.[0];
    if (!ii) continue;
    info[(alias[p.title] ?? p.title).replace(/^File:/, "")] = {
      thumb: ii.thumburl ?? ii.url,
      page: ii.descriptionurl,
      license: ii.extmetadata?.NonFree?.value ? "fair use" : ii.extmetadata?.LicenseShortName?.value ?? null,
    };
  }
  await sleep(250);
}

/* 3) descargar */
const meta = {};
let ok = 0, failed = 0;
for (const { key, title } of clubs) {
  const file = fileOf[title];
  const i = file && info[file];
  if (!i?.thumb) continue;
  const [iso, club] = key.split("|");
  const slug = clubSlug(club);
  const dest = path.resolve(`public/crests/${iso.toLowerCase()}/${slug}.png`);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  try {
    const r = await fetch(i.thumb, { headers: UA });
    if (!r.ok) throw new Error(String(r.status));
    const buf = Buffer.from(await r.arrayBuffer());
    if (buf.length < 200) throw new Error("tiny");
    fs.writeFileSync(dest, buf);
    (meta[iso] ??= {})[slug] = { file, license: i.license, source: i.page };
    ok++;
  } catch (e) {
    failed++;
    console.log("fail", key, e.message);
  }
  await sleep(120);
}
fs.writeFileSync(path.resolve("src/features/country/data/clubCrests.json"), JSON.stringify(meta) + "\n");
console.log({ clubs: clubs.length, withFile: Object.keys(fileOf).length, downloaded: ok, failed });
