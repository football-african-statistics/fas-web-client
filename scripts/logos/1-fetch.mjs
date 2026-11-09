// Logos de las ligas nacionales y de las academias desde Wikipedia.
// - Ligas: artículo de la fuente de cada 1.ª división (COUNTRY_LEAGUES[iso].source).
//   Si es el artículo de una temporada sin logo, se sigue el enlace a la
//   competición (campo competition / league / tournament del infobox), el título
//   sin la temporada ("2025–26 Girabola" → "Girabola") y el nombre de la liga,
//   este último solo si el artículo menciona el país.
// - Academias: artículo de Wikipedia de cada academia (academies.json → wiki).
// - Campo del infobox: logo / crest / badge, o image si el nombre del fichero
//   indica que es un logo o la ficha es de liga/club (para no tomar fotos de
//   instalaciones).
// - Miniatura PNG de 128 px en public/logos/<leagues|academies>/<id>.png y
//   metadatos ({ file, license, source }) en src/features/<…>/data/*Logos.json.
// Igual que los escudos de clubes, la mayoría son logos no libres alojados en
// Wikipedia bajo "uso legítimo".
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const { COUNTRY_LEAGUES } = await import(pathToFileURL(path.resolve("src/features/country/data/countryLeagues.js")).href);
const ACADEMIES = JSON.parse(fs.readFileSync(path.resolve("src/features/academies/data/academies.json"), "utf8"));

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
const titleOf = (url) => decodeURIComponent(String(url).split("/wiki/")[1] ?? "").replace(/_/g, " ").split("#")[0];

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

const FILE = String.raw`(?:\[\[(?:File|Image):)?([^|\]\n{}<]+\.(?:svg|png|jpe?g|gif))`;
const logoFile = (wt) => {
  const box = wt.slice(0, 6000);
  const m = box.match(new RegExp(String.raw`\|\s*(?:logo|crest|badge|emblem)\s*=\s*` + FILE, "i"));
  if (m) return m[1].trim().replace(/_/g, " ");
  const im = box.match(new RegExp(String.raw`\|\s*image\s*=\s*` + FILE, "i"));
  // En las fichas de liga y de club, image es el logo; en otras, solo si el nombre lo indica.
  if (im && (/\{\{\s*Infobox (?:football|soccer) (?:league|club)\b/i.test(box) || /logo|crest|badge|emblem|escudo|emblème/i.test(im[1]))) return im[1].trim().replace(/_/g, " ");
  return null;
};

/* entidades: { kind, id, titles: candidatos en orden, country? } */
const { AFRICA_COUNTRIES } = await import(pathToFileURL(path.resolve("src/features/map/data/africaCountries.js")).href);
const stripSeason = (t) => t.replace(/^\d{4}(?:[–-]\d{2,4})?\s+/, "");
const items = [];
for (const [iso, c] of Object.entries(COUNTRY_LEAGUES)) {
  const d1 = c.leagues.find((l) => l.tier === 1);
  if (!d1) continue;
  const src = c.source ? titleOf(c.source) : null;
  const titles = [src, src && stripSeason(src), d1.name, d1.sponsorName].filter(Boolean);
  items.push({ kind: "leagues", id: d1.id, titles: [...new Set(titles)], country: AFRICA_COUNTRIES[iso]?.name, strict: new Set([d1.name, d1.sponsorName]) });
}
for (const a of ACADEMIES) if (a.wiki) items.push({ kind: "academies", id: a.id, titles: [titleOf(a.wiki)] });

/* 1) fichero del logo: primer candidato con logo (o enlace a la competición con logo) */
const fileOf = {};
const linkOf = (wt) => wt.match(/\|\s*(?:competition|league|tournament)\s*=\s*(?:'')?\[\[([^|\]#]+)/i)?.[1].trim();
let text = await wikitexts([...new Set(items.flatMap((i) => i.titles))]);
const parents = [...new Set(items.flatMap((i) => i.titles.map((t) => linkOf(text[t] ?? "")).filter(Boolean)))];
text = { ...text, ...(await wikitexts(parents.filter((t) => !(t in text)))) };
for (const it of items) {
  for (const t of it.titles) {
    const wt = text[t] ?? "";
    // Nombres genéricos ("Ligue 1", "Premier League") solo si el artículo es del país.
    if (it.strict?.has(t) && it.country && !wt.slice(0, 4000).includes(it.country)) continue;
    // Solo las ligas siguen el enlace a la competición (en un club, league = su liga).
    const f = logoFile(wt) ?? (it.kind === "leagues" ? logoFile(text[linkOf(wt)] ?? "") : null);
    if (f) { fileOf[it.id] = f; break; }
  }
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
const meta = { leagues: {}, academies: {} };
let ok = 0, failed = 0;
for (const { kind, id } of items) {
  const file = fileOf[id];
  const i = file && info[file];
  if (!i?.thumb) continue;
  const dest = path.resolve(`public/logos/${kind}/${id}.png`);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  try {
    const r = await fetch(i.thumb, { headers: UA });
    if (!r.ok) throw new Error(String(r.status));
    const buf = Buffer.from(await r.arrayBuffer());
    if (buf.length < 200) throw new Error("tiny");
    fs.writeFileSync(dest, buf);
    meta[kind][id] = { file, license: i.license, source: i.page };
    ok++;
  } catch (e) {
    failed++;
    console.log("fail", kind, id, e.message);
  }
  await sleep(120);
}
fs.writeFileSync(path.resolve("src/features/country/data/leagueLogos.json"), JSON.stringify(meta.leagues) + "\n");
fs.writeFileSync(path.resolve("src/features/academies/data/academyLogos.json"), JSON.stringify(meta.academies) + "\n");
console.log({
  leagues: `${Object.keys(meta.leagues).length}/${items.filter((i) => i.kind === "leagues").length}`,
  academies: `${Object.keys(meta.academies).length}/${items.filter((i) => i.kind === "academies").length}`,
  failed,
});
