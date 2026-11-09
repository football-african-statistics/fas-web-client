// Identidad de los clubes de las ligas nacionales (Wikipedia + Wikidata):
// - Infobox del artículo del club: nombre completo, apodo, fundación,
//   presidente, estadio, capacidad, web y colores de la 1.ª y 2.ª equipación.
// - Wikidata del club: web oficial (P856), dirección (P6375), fundación (P571)
//   cuando el infobox no los da.
// - Wikidata de los jugadores de la plantilla (enlazados desde la tabla del
//   artículo del club): fecha de nacimiento (P569) → edad media.
// Salida: src/features/country/data/clubIdentity.json
//   { ISO: { slug: { fullName?, nickname?, founded?, president?, presidentTitle?,
//     stadium?, capacity?, website?, address?, kits?: { home?, away? },
//     age?: { avg, n } } } }   (kit = { shirt, shorts, socks } en hex)
// Caché: .cache/ (wikitexto, pageprops y entidades).
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL, fileURLToPath } from "node:url";

const ROOT = process.argv[2] ?? process.cwd();
const CACHE = path.join(path.dirname(fileURLToPath(import.meta.url)), ".cache");
fs.mkdirSync(CACHE, { recursive: true });
const { clubSlug } = await import(pathToFileURL(path.join(ROOT, "src/features/country/data/countryLeagues.js")).href);
const squads = JSON.parse(fs.readFileSync(path.join(ROOT, "scripts/club-squads/.cache/squads.json"), "utf8"));
const UA = { "User-Agent": "FAS-web-client data import (contact: vizmar.vizcaino@gmail.com)" };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const getJson = async (url) => {
  for (let i = 0; i < 5; i++) {
    const r = await fetch(url, { headers: UA }).catch(() => null);
    if (r?.ok) return r.json();
    await sleep(2000 * (i + 1));
  }
  throw new Error(url.slice(0, 160));
};
const wp = (p) => getJson("https://en.wikipedia.org/w/api.php?" + new URLSearchParams({ format: "json", formatversion: "2", ...p }));
const wd = (p) => getJson("https://www.wikidata.org/w/api.php?" + new URLSearchParams({ format: "json", formatversion: "2", ...p }));
const cached = async (name, fn) => {
  const f = path.join(CACHE, name + ".json");
  if (fs.existsSync(f)) return JSON.parse(fs.readFileSync(f, "utf8"));
  const v = await fn();
  fs.writeFileSync(f, JSON.stringify(v));
  return v;
};
const chunks = (arr, n = 50) => Array.from({ length: Math.ceil(arr.length / n) }, (_, i) => arr.slice(i * n, i * n + n));

/** Texto plano de un valor de infobox. */
const clean = (s) => String(s ?? "")
  .replace(/<!--[\s\S]*?-->/g, "")
  .replace(/<ref[^>]*\/>/gi, "").replace(/<ref[\s\S]*?<\/ref>/gi, "")
  .replace(/<br\s*\/?>/gi, " / ")
  .replace(/\{\{\s*(?:plainlist|unbulleted list|ubl|flatlist|hlist)\s*\|/gi, "{{list|")
  .replace(/\{\{\s*list\|([\s\S]*?)\}\}/gi, (_, x) => x.split(/\s*\|\s*|\n\*\s*/).map((y) => y.replace(/^\*\s*/, "")).filter(Boolean).join(" / "))
  .replace(/\{\{\s*(?:nowrap|small|nobold|lang\|[a-z-]+)\s*\|([^{}]*)\}\}/gi, "$1")
  .replace(/\[\[(?:[^|\]]*\|)?([^\]]*)\]\]/g, "$1")
  .replace(/\{\{[^{}]*\}\}/g, "")
  .replace(/'''?/g, "").replace(/<[^>]+>/g, "")
  .replace(/^\s*\*\s*/gm, "").replace(/\s+/g, " ").replace(/^[\s/,]+|[\s/,]+$/g, "").trim();

/** Infobox football club → { param: valor crudo } (respeta plantillas y enlaces anidados). */
const infobox = (wt) => {
  const start = wt.search(/\{\{\s*Infobox football club/i);
  if (start < 0) return null;
  let depth = 0, i = start;
  for (; i < wt.length - 1; i++) {
    if (wt[i] === "{" && wt[i + 1] === "{") { depth++; i++; } else if (wt[i] === "}" && wt[i + 1] === "}") { depth--; i++; if (depth === 0) break; }
  }
  const body = wt.slice(start + 2, i - 1);
  const out = {};
  let buf = "", d = 0;
  const flush = () => { const m = buf.match(/^\s*([\w ]+?)\s*=([\s\S]*)$/); if (m) out[m[1].toLowerCase()] = m[2].trim(); buf = ""; };
  for (let k = 0; k < body.length; k++) {
    const c = body[k], n = body[k + 1];
    if ((c === "[" && n === "[") || (c === "{" && n === "{")) { d++; buf += c + n; k++; continue; }
    if ((c === "]" && n === "]") || (c === "}" && n === "}")) { d--; buf += c + n; k++; continue; }
    if (c === "|" && d === 0) { flush(); continue; }
    buf += c;
  }
  flush();
  return out;
};

const yearOf = (s) => String(s ?? "").match(/\b(1[89]\d\d|20[0-2]\d)\b/)?.[1] ?? null;
const capacityOf = (s) => {
  const m = clean(s).replace(/(\d)[,.\s](?=\d{3}\b)/g, "$1").match(/\b(\d{3,6})\b/);
  return m ? Number(m[1]) : null;
};
const websiteOf = (s) => {
  const raw = String(s ?? "");
  const m = raw.match(/\{\{\s*(?:URL|url|official website)\s*\|\s*([^|}]+)/) ?? raw.match(/\[?(https?:\/\/[^\s\]|]+)/) ?? raw.match(/\b((?:www\.)?[a-z0-9-]+(?:\.[a-z0-9-]+)+(?:\/\S*)?)/i);
  if (!m) return null;
  const url = m[1].trim().replace(/^(?!https?:\/\/)/, "https://");
  try { return new URL(url).href.replace(/\/$/, ""); } catch { return null; }
};
const hex = (s) => { const m = String(s ?? "").match(/^#?([0-9a-f]{6}|[0-9a-f]{3})\b/i); return m ? "#" + m[1].toUpperCase() : null; };
const kitOf = (box, n) => {
  const shirt = hex(box[`body${n}`]), shorts = hex(box[`shorts${n}`]), socks = hex(box[`socks${n}`]);
  return shirt || shorts ? { shirt, shorts, socks } : null;
};
/** Enlaces de los jugadores de las tablas de plantilla: nombre mostrado → artículo. */
const playerLinks = (wt) => {
  const out = {};
  for (const m of wt.matchAll(/\{\{\s*(?:Fs player|Football squad player|fs player2?)\s*\|([^{}]*(?:\{\{[^{}]*\}\}[^{}]*)*)\}\}/gi)) {
    const name = m[1].match(/\|\s*name\s*=\s*\[\[([^|\]]+)(?:\|([^\]]+))?\]\]/i);
    if (name) out[clean(name[2] ?? name[1])] = name[1].trim();
  }
  return out;
};

/* 1) artículos de los clubes (wikitexto + elemento de Wikidata) */
const clubs = Object.entries(squads).filter(([, v]) => v).map(([key, v]) => ({ key, title: decodeURIComponent(v.wiki.split("/wiki/")[1]).replace(/_/g, " "), names: new Set((v.squad ?? []).map((p) => p.name)) }));
const pages = await cached("clubs", async () => {
  const out = {};
  for (const batch of chunks([...new Set(clubs.map((c) => c.title))])) {
    const j = await wp({ action: "query", prop: "revisions|pageprops", ppprop: "wikibase_item", rvprop: "content", rvslots: "main", redirects: "1", titles: batch.join("|") });
    const alias = {};
    for (const r of [...(j.query.normalized ?? []), ...(j.query.redirects ?? [])]) alias[r.to] = [...(alias[r.to] ?? []), r.from];
    for (const p of j.query.pages) {
      const v = { wt: p.revisions?.[0]?.slots?.main?.content ?? "", qid: p.pageprops?.wikibase_item ?? null };
      out[p.title] = v;
      for (const a of alias[p.title] ?? []) { out[a] = v; for (const b of alias[a] ?? []) out[b] = v; }
    }
    await sleep(200);
  }
  return out;
});

/* 2) Wikidata de los clubes */
const clubQids = [...new Set(Object.values(pages).map((p) => p.qid).filter(Boolean))];
const clubEntities = await cached("club-entities", async () => {
  const out = {};
  for (const batch of chunks(clubQids)) {
    const j = await wd({ action: "wbgetentities", ids: batch.join("|"), props: "claims" });
    for (const [id, e] of Object.entries(j.entities ?? {})) {
      const c = e.claims ?? {};
      const val = (p) => c[p]?.find((x) => x.rank !== "deprecated")?.mainsnak?.datavalue?.value;
      out[id] = {
        website: val("P856") ?? null,
        address: val("P6375")?.text ?? null,
        founded: val("P571")?.time?.match(/^\+?(\d{4})/)?.[1] ?? null,
      };
    }
    await sleep(200);
  }
  return out;
});

/* 3) jugadores: artículo → Wikidata → fecha de nacimiento */
const playerTitle = {};
for (const c of clubs) {
  const links = playerLinks(pages[c.title]?.wt ?? "");
  for (const [shown, title] of Object.entries(links)) if (c.names.has(shown)) playerTitle[`${c.key}|${shown}`] = title;
}
const titles = [...new Set(Object.values(playerTitle))];
const playerQid = await cached("player-qids", async () => {
  const out = {};
  for (const batch of chunks(titles)) {
    const j = await wp({ action: "query", prop: "pageprops", ppprop: "wikibase_item", redirects: "1", titles: batch.join("|") });
    const back = {};
    for (const r of [...(j.query.normalized ?? []), ...(j.query.redirects ?? [])]) back[r.to] = [...(back[r.to] ?? []), r.from];
    for (const p of j.query.pages) {
      const q = p.pageprops?.wikibase_item;
      if (!q) continue;
      out[p.title] = q;
      for (const a of back[p.title] ?? []) { out[a] = q; for (const b of back[a] ?? []) out[b] = q; }
    }
    await sleep(150);
  }
  return out;
});
const births = await cached("player-births", async () => {
  const out = {};
  for (const batch of chunks([...new Set(Object.values(playerQid))])) {
    const j = await wd({ action: "wbgetentities", ids: batch.join("|"), props: "claims" });
    for (const [id, e] of Object.entries(j.entities ?? {})) {
      const t = e.claims?.P569?.[0]?.mainsnak?.datavalue?.value;
      // solo fechas con precisión de día (11) o mes (10)
      if (t && t.precision >= 10) out[id] = t.time.replace(/^\+/, "").slice(0, 10);
    }
    await sleep(200);
  }
  return out;
});

/* 4) salida */
const REF = new Date(fs.statSync(path.join(CACHE, "player-births.json")).mtime);
const ageAt = (d) => (REF - new Date(d.replace(/-00/g, "-01"))) / (365.2425 * 864e5);
const out = {};
const stats = { clubs: 0, fullName: 0, founded: 0, president: 0, stadium: 0, capacity: 0, website: 0, address: 0, kitHome: 0, kitAway: 0, age: 0, playersWithBirth: 0 };
for (const c of clubs) {
  const page = pages[c.title];
  if (!page) continue;
  const box = infobox(page.wt) ?? {};
  const ent = clubEntities[page.qid] ?? {};
  const [iso, club] = c.key.split("|");
  const ages = [...c.names].map((n) => births[playerQid[playerTitle[`${c.key}|${n}`]]]).filter(Boolean).map(ageAt).filter((a) => a > 14 && a < 50);
  // Valores con restos de sintaxis o de parámetros mal cerrados en el infobox → descartados.
  const ok = (s) => (s && !/[=|{}[\]]|\.{3,}/.test(s) ? s : null);
  const president = ok(clean(box.chairman || box.president || box.owner).replace(/\b\d+px\b/g, "").trim());
  const presTitle = clean(box.chrtitle) || (box.chairman ? "Chairman" : box.president ? "President" : box.owner ? "Owner" : null);
  const rec = {
    fullName: ok(clean(box.fullname)),
    // los dos primeros apodos
    nickname: ok(clean(box.nickname).split(" / ").slice(0, 2).join(" / ")),
    founded: yearOf(box.founded) ?? ent.founded ?? null,
    president: president && president.length < 80 ? president : null,
    presidentTitle: president ? presTitle : null,
    stadium: ok(clean(box.ground).split(/,|\(| \/ /)[0].trim()),
    capacity: capacityOf(box.capacity),
    website: websiteOf(box.website) ?? (ent.website ? websiteOf(ent.website) : null),
    address: ent.address ?? null,
    kits: { home: kitOf(box, 1), away: kitOf(box, 2) },
    // edad media solo si al menos la mitad de la plantilla (y 5 jugadores) tiene fecha de
    // nacimiento: con menos, la muestra se sesga hacia los veteranos con artículo
    age: ages.length >= Math.max(5, c.names.size / 2) ? { avg: Math.round((ages.reduce((a, b) => a + b, 0) / ages.length) * 10) / 10, n: ages.length } : null,
  };
  if (!rec.kits.home && !rec.kits.away) rec.kits = null;
  const compact = Object.fromEntries(Object.entries(rec).filter(([, v]) => v != null));
  (out[iso] ??= {})[clubSlug(club)] = compact;
  stats.clubs++;
  for (const k of ["fullName", "founded", "president", "stadium", "capacity", "website", "address"]) if (rec[k]) stats[k]++;
  if (rec.kits?.home) stats.kitHome++;
  if (rec.kits?.away) stats.kitAway++;
  if (rec.age) { stats.age++; stats.playersWithBirth += rec.age.n; }
}
fs.writeFileSync(path.join(ROOT, "src/features/country/data/clubIdentity.json"), JSON.stringify(out) + "\n");
console.log(stats, { playerLinks: Object.keys(playerTitle).length, playerQids: Object.keys(playerQid).length, births: Object.keys(births).length });
