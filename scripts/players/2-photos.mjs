// Fotos de los jugadores de las plantillas que tienen artículo en Wikipedia
// (src/features/player/data/leaguePlayers.json → wiki):
// 1. imagen principal libre del artículo (PageImages, pilicense=free);
// 2. si no hay, la imagen (P18) de su elemento de Wikidata.
// Solo imágenes libres de Wikimedia Commons. Miniatura de 160 px en
// public/players/<iso>/<club>/<jugador>.jpg y metadatos (file, license,
// artist, source) en src/features/player/data/playerPhotos.json.
import fs from "node:fs";
import path from "node:path";

const PLAYERS = JSON.parse(fs.readFileSync(path.resolve("src/features/player/data/leaguePlayers.json"), "utf8"));
const OUT = path.resolve("src/features/player/data/playerPhotos.json");
const UA = { "User-Agent": "FAS-web-client data import (contact: vizmar.vizcaino@gmail.com)" };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const get = async (host, p) => {
  for (let i = 0; i < 5; i++) {
    const r = await fetch(`https://${host}/w/api.php?` + new URLSearchParams({ format: "json", formatversion: "2", ...p }), { headers: UA }).catch(() => null);
    if (r?.ok) return r.json();
    await sleep(2000 * (i + 1));
  }
  throw new Error("api " + host);
};
const chunks = (arr, n = 50) => Array.from({ length: Math.ceil(arr.length / n) }, (_, i) => arr.slice(i * n, i * n + n));
const strip = (html) => String(html ?? "").replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim() || null;

/* jugadores: { key: "ISO|club|jugador", title } */
const players = [];
for (const [iso, clubs] of Object.entries(PLAYERS)) for (const [club, ps] of Object.entries(clubs)) for (const [pl, p] of Object.entries(ps)) if (p.wiki) players.push({ iso, club, pl, title: p.wiki });

/* 1) imagen libre del artículo y elemento de Wikidata */
const fileOf = {}, qidOf = {};
for (const batch of chunks(players)) {
  const j = await get("en.wikipedia.org", { action: "query", prop: "pageimages|pageprops", piprop: "name", pilicense: "free", ppprop: "wikibase_item", titles: batch.map((p) => p.title).join("|"), redirects: "1" });
  const alias = {}; for (const r of [...(j.query.normalized ?? []), ...(j.query.redirects ?? [])]) alias[r.from] = r.to;
  const byT = Object.fromEntries(j.query.pages.map((p) => [p.title, p]));
  for (const p of batch) {
    let t = p.title; for (let k = 0; k < 3 && alias[t]; k++) t = alias[t];
    const page = byT[t];
    if (page?.pageimage) fileOf[p.title] = page.pageimage.replace(/_/g, " ");
    if (page?.pageprops?.wikibase_item) qidOf[p.title] = page.pageprops.wikibase_item;
  }
  await sleep(250);
}

/* 2) P18 de Wikidata para los que no tienen imagen en el artículo */
const missing = players.filter((p) => !fileOf[p.title] && qidOf[p.title]);
for (const batch of chunks(missing)) {
  const j = await get("www.wikidata.org", { action: "wbgetentities", ids: batch.map((p) => qidOf[p.title]).join("|"), props: "claims" });
  for (const p of batch) {
    const f = j.entities?.[qidOf[p.title]]?.claims?.P18?.[0]?.mainsnak?.datavalue?.value;
    if (f) fileOf[p.title] = f;
  }
  await sleep(300);
}

/* 3) miniatura, licencia y autor (Commons) */
const files = [...new Set(Object.values(fileOf))];
const info = {};
for (const batch of chunks(files)) {
  const j = await get("commons.wikimedia.org", {
    action: "query", prop: "imageinfo", iiprop: "url|extmetadata", iiurlwidth: "160",
    iiextmetadatafilter: "LicenseShortName|Artist|NonFree", titles: batch.map((f) => "File:" + f).join("|"),
  });
  const alias = {}; for (const r of j.query.normalized ?? []) alias[r.to] = r.from;
  for (const p of j.query.pages) {
    const ii = p.imageinfo?.[0];
    if (!ii || ii.extmetadata?.NonFree?.value) continue;
    info[(alias[p.title] ?? p.title).replace(/^File:/, "")] = {
      thumb: ii.thumburl ?? ii.url, page: ii.descriptionurl,
      license: ii.extmetadata?.LicenseShortName?.value ?? null, artist: strip(ii.extmetadata?.Artist?.value),
    };
  }
  await sleep(250);
}

/* 4) descargar */
const meta = {};
let ok = 0, failed = 0;
for (const p of players) {
  const i = info[fileOf[p.title]];
  if (!i?.thumb) continue;
  const rel = `players/${p.iso.toLowerCase()}/${p.club}/${p.pl}.jpg`;
  const dest = path.resolve("public", rel);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  try {
    const r = await fetch(i.thumb, { headers: UA });
    if (!r.ok) throw new Error(String(r.status));
    const buf = Buffer.from(await r.arrayBuffer());
    if (buf.length < 500) throw new Error("tiny");
    fs.writeFileSync(dest, buf);
    ((meta[p.iso] ??= {})[p.club] ??= {})[p.pl] = { file: fileOf[p.title], license: i.license, artist: i.artist, source: i.page };
    ok++;
  } catch (e) {
    failed++;
    console.log("fail", p.title, e.message);
  }
  await sleep(150);
}
fs.writeFileSync(OUT, JSON.stringify(meta) + "\n");
console.log({ players: players.length, withFile: Object.keys(fileOf).length, downloaded: ok, failed });
