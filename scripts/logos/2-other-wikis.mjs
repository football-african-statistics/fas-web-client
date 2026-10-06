// Completa los logos que no están en la Wikipedia en inglés (1-fetch.mjs) con
// las de otros idiomas (francés, portugués, árabe, español…), siguiendo los
// enlaces entre idiomas de Wikidata. Mismo criterio de campo: logo / emblème /
// logotipo / شعار, o la imagen de la ficha si el nombre del fichero indica que
// es un logo. Añade a leagueLogos.json / academyLogos.json y descarga a
// public/logos/<leagues|academies>/<id>.png.
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const { COUNTRY_LEAGUES } = await import(pathToFileURL(path.resolve("src/features/country/data/countryLeagues.js")).href);
const ACADEMIES = JSON.parse(fs.readFileSync(path.resolve("src/features/academies/data/academies.json"), "utf8"));
const OUT = {
  leagues: path.resolve("src/features/country/data/leagueLogos.json"),
  academies: path.resolve("src/features/academies/data/academyLogos.json"),
};
const meta = { leagues: JSON.parse(fs.readFileSync(OUT.leagues, "utf8")), academies: JSON.parse(fs.readFileSync(OUT.academies, "utf8")) };
const LANGS = ["fr", "pt", "ar", "es", "it", "de", "arz", "sw"];

const UA = { "User-Agent": "FAS-web-client data import (contact: vizmar.vizcaino@gmail.com)" };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const get = async (host, p) => {
  for (let i = 0; i < 4; i++) {
    const r = await fetch(`https://${host}/w/api.php?` + new URLSearchParams({ format: "json", formatversion: "2", ...p }), { headers: UA });
    if (r.ok) return r.json();
    await sleep(1500 * (i + 1));
  }
  throw new Error("api " + host);
};
const titleOf = (url) => decodeURIComponent(String(url).split("/wiki/")[1] ?? "").replace(/_/g, " ").split("#")[0];

const FILE = String.raw`(?:\[\[[^:\]|]+:)?([^|\]\n{}<=]+\.(?:svg|png|jpe?g|gif))`;
const LOGO_NAME = /logo|emblem|embl[eè]me|crest|badge|escudo|blason|[ée]cusson|ins[ií]gnia|stemma|wappen|شعار/i;
// Varias Wikipedias ponen la bandera (o el mapa-bandera) del país como logo de la liga.
const NOT_LOGO = /flag|bandeira|bandera|drapeau|bandiera|flagge|علم/i;
const logoFile = (wt) => {
  const box = wt.slice(0, 8000);
  const m = box.match(new RegExp(String.raw`\|\s*(?:logo|logotipo|logotype|embl[eè]me|emblema|escudo|stemma|شعار)\s*=\s*` + FILE, "i"));
  if (m && !NOT_LOGO.test(m[1])) return m[1].trim().replace(/_/g, " ");
  const im = box.match(new RegExp(String.raw`\|\s*(?:image|imagem|imagen|immagine|bild|صورة)\s*=\s*` + FILE, "i"));
  if (im && LOGO_NAME.test(im[1]) && !NOT_LOGO.test(im[1])) return im[1].trim().replace(/_/g, " ");
  return null;
};

/* pendientes: 1.ª división y academias con artículo en inglés, sin logo */
const items = [];
for (const c of Object.values(COUNTRY_LEAGUES)) {
  const d1 = c.leagues.find((l) => l.tier === 1);
  if (d1 && c.source && !meta.leagues[d1.id]) items.push({ kind: "leagues", id: d1.id, en: titleOf(c.source) });
}
for (const a of ACADEMIES) if (a.wiki && !meta.academies[a.id]) items.push({ kind: "academies", id: a.id, en: titleOf(a.wiki) });

/* 1) enlaces a otros idiomas (Wikidata) */
const links = {};
for (let i = 0; i < items.length; i += 40) {
  const batch = items.slice(i, i + 40);
  const j = await get("www.wikidata.org", { action: "wbgetentities", sites: "enwiki", props: "sitelinks", titles: batch.map((x) => x.en).join("|") });
  for (const e of Object.values(j.entities ?? {})) {
    const en = e.sitelinks?.enwiki?.title;
    if (en) links[en] = Object.fromEntries(LANGS.filter((l) => e.sitelinks[`${l}wiki`]).map((l) => [l, e.sitelinks[`${l}wiki`].title]));
  }
  await sleep(300);
}

/* 2) logo en la ficha de cada idioma, en el orden de LANGS */
const found = {};
for (const lang of LANGS) {
  const todo = items.filter((it) => !found[it.id] && links[it.en]?.[lang]);
  for (let i = 0; i < todo.length; i += 40) {
    const batch = todo.slice(i, i + 40);
    const host = `${lang}.wikipedia.org`;
    const j = await get(host, { action: "query", prop: "revisions", rvprop: "content", rvslots: "main", titles: batch.map((x) => links[x.en][lang]).join("|"), redirects: "1" });
    const alias = {}; for (const r of [...(j.query.normalized ?? []), ...(j.query.redirects ?? [])]) alias[r.from] = r.to;
    const byT = Object.fromEntries(j.query.pages.map((p) => [p.title, p.revisions?.[0]?.slots?.main?.content ?? ""]));
    for (const it of batch) {
      let t = links[it.en][lang]; for (let k = 0; k < 3 && alias[t]; k++) t = alias[t];
      const f = logoFile(byT[t] ?? "");
      if (f) found[it.id] = { ...it, host, file: f, page: `https://${host}/wiki/${encodeURIComponent(t.replace(/ /g, "_"))}` };
    }
    await sleep(300);
  }
}

/* 3) miniatura (el fichero puede ser local de esa Wikipedia o de Commons) y descarga */
let ok = 0;
for (const f of Object.values(found)) {
  const j = await get(f.host, { action: "query", prop: "imageinfo", iiprop: "url|extmetadata", iiurlwidth: "128", iiextmetadatafilter: "LicenseShortName|NonFree", titles: "File:" + f.file });
  const ii = j.query.pages[0]?.imageinfo?.[0];
  if (!ii) { console.log("no file", f.id, f.host, f.file); continue; }
  const r = await fetch(ii.thumburl ?? ii.url, { headers: UA });
  const buf = Buffer.from(await r.arrayBuffer());
  if (!r.ok || buf.length < 200) { console.log("fail", f.id); continue; }
  const dest = path.resolve(`public/logos/${f.kind}/${f.id}.png`);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(dest, buf);
  meta[f.kind][f.id] = { file: f.file, license: ii.extmetadata?.NonFree?.value ? "fair use" : ii.extmetadata?.LicenseShortName?.value ?? null, source: ii.descriptionurl, article: f.page };
  console.log(f.kind, f.id, "←", f.host, f.file);
  ok++;
  await sleep(150);
}
for (const k of Object.keys(OUT)) fs.writeFileSync(OUT[k], JSON.stringify(meta[k]) + "\n");
console.log({ pending: items.length, withLinks: items.filter((i) => links[i.en]).length, downloaded: ok });
