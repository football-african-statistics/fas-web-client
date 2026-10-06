// Escudos de las selecciones nacionales (masculina y femenina) desde Wikipedia.
// - Fichero del infobox (Badge / logo / image) del artículo de cada selección
//   (títulos de src/features/nationalTeams/data/nationalTeams.json). Muchos
//   artículos ponen la bandera en lugar del escudo; entonces se usa el logo del
//   artículo de la federación (campo Association). Sin escudo → bandera en la web.
// - Miniatura PNG de 128 px en public/crests/national/<iso>-<men|women>.png.
// - Metadatos en src/features/nationalTeams/data/nationalCrests.json.
// Si la femenina no tiene escudo propio, usa el de la federación (masculina).
import fs from "node:fs";
import path from "node:path";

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

const teams = JSON.parse(fs.readFileSync(path.resolve("src/features/nationalTeams/data/nationalTeams.json"), "utf8"));
const entries = [];
for (const [iso, t] of Object.entries(teams)) for (const g of ["men", "women"]) if (t[g]?.title) entries.push({ iso, gender: g, title: t[g].title });

const FILE_RE = /\|\s*(?:badge|logo|crest|image)\s*=\s*(?:\[\[(?:File|Image):)?([^|\]\n{}<]+\.(?:svg|png|jpe?g|gif))/i;
const isFlag = (f) => /^flag of /i.test(f);
/** { título pedido: wikitext } siguiendo redirecciones. */
const wikitexts = async (titles) => {
  const out = {};
  for (let i = 0; i < titles.length; i += 50) {
    const batch = titles.slice(i, i + 50);
    const j = await api({ action: "query", prop: "revisions", rvprop: "content", rvslots: "main", titles: batch.join("|"), redirects: "1" });
    const alias = {}; for (const r of [...(j.query.normalized ?? []), ...(j.query.redirects ?? [])]) alias[r.from] = r.to;
    const byT = Object.fromEntries(j.query.pages.map((p) => [p.title, p.revisions?.[0]?.slots?.main?.content ?? ""]));
    for (const t of batch) { let f = t; for (let k = 0; k < 3 && alias[f]; k++) f = alias[f]; out[t] = byT[f] ?? ""; }
    await sleep(250);
  }
  return out;
};

/* 1) fichero del escudo: infobox de la selección o, si es una bandera, de la federación */
const fileOf = {};
const fedOf = {};
const teamText = await wikitexts(entries.map((e) => e.title));
for (const { title } of entries) {
  const wt = teamText[title];
  const m = wt.match(FILE_RE);
  if (m && !isFlag(m[1].trim())) fileOf[title] = m[1].trim().replace(/_/g, " ");
  const a = wt.match(/\|\s*association\s*=\s*(?:'')?\[\[([^|\]#]+)/i);
  if (a) fedOf[title] = a[1].trim();
}
const fedText = await wikitexts([...new Set(Object.values(fedOf))]);
for (const { title } of entries) {
  if (fileOf[title]) continue;
  const m = (fedText[fedOf[title]] ?? "").match(FILE_RE);
  if (m && !isFlag(m[1].trim())) fileOf[title] = m[1].trim().replace(/_/g, " ");
}

/* 2) miniatura y licencia */
const files = [...new Set(Object.values(fileOf))];
const info = {};
for (let i = 0; i < files.length; i += 50) {
  const j = await api({
    action: "query", prop: "imageinfo", iiprop: "url|extmetadata", iiurlwidth: "128",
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
for (const { iso, gender, title } of entries) {
  const file = fileOf[title];
  const i = file && info[file];
  if (!i?.thumb) continue;
  const name = `${iso.toLowerCase()}-${gender}.png`;
  const dest = path.resolve(`public/crests/national/${name}`);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  try {
    const r = await fetch(i.thumb, { headers: UA });
    if (!r.ok) throw new Error(String(r.status));
    const buf = Buffer.from(await r.arrayBuffer());
    if (buf.length < 200) throw new Error("tiny");
    fs.writeFileSync(dest, buf);
    (meta[iso] ??= {})[gender] = { file, license: i.license, source: i.page };
    ok++;
  } catch (e) {
    failed++;
    console.log("fail", iso, gender, e.message);
  }
  await sleep(120);
}
// Femenina sin escudo propio → el de la federación.
for (const [iso, m] of Object.entries(meta)) if (m.men && !m.women && teams[iso]?.women) m.women = { ...m.men, shared: true };
fs.writeFileSync(path.resolve("src/features/nationalTeams/data/nationalCrests.json"), JSON.stringify(meta) + "\n");
const missing = Object.keys(teams).filter((iso) => !meta[iso]?.men);
console.log({ teams: entries.length, withFile: Object.keys(fileOf).length, downloaded: ok, failed, missingMen: missing });
