// Datos reales de los entrenadores de los clubes de las ligas nacionales:
// - el artículo del entrenador se toma del enlace `manager`/`head coach` del
//   infobox del club (caché de scripts/club-identity);
// - de su elemento de Wikidata: nacimiento (P569) y lugar (P19), nacionalidad
//   (P27), posición como jugador (P413), equipos entrenados (P6087) y equipos
//   en los que jugó (P54), con años de inicio/fin (P580/P582).
// Salida: src/features/coaching/data/clubCoaches.json
//   { ISO: { clubSlug: { name, wiki?, born?, birthPlace?, nationality?, position?,
//     coached?: [[equipo, desde, hasta]], played?: [[equipo, desde, hasta]] } } }
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL, fileURLToPath } from "node:url";

const ROOT = process.argv[2] ?? process.cwd();
const CACHE = path.join(path.dirname(fileURLToPath(import.meta.url)), ".cache");
fs.mkdirSync(CACHE, { recursive: true });
const { clubSlug } = await import(pathToFileURL(path.join(ROOT, "src/features/country/data/countryLeagues.js")).href);
const { AFRICA_COUNTRY_LIST } = await import(pathToFileURL(path.join(ROOT, "src/features/map/data/africaCountries.js")).href);
const AFRICAN = new Set([...AFRICA_COUNTRY_LIST.map((c) => c.name), "Ivory Coast", "Democratic Republic of the Congo", "Republic of the Congo", "Cape Verde", "Eswatini", "The Gambia"]);
const squads = JSON.parse(fs.readFileSync(path.join(ROOT, "scripts/club-squads/.cache/squads.json"), "utf8"));
const pages = JSON.parse(fs.readFileSync(path.join(ROOT, "scripts/club-identity/.cache/clubs.json"), "utf8"));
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
const cleanName = (s) => String(s ?? "").replace(/\{\{[\s\S]*$/, "").replace(/\s*\((?:head coach|interim|caretaker|coach|manager)[^)]*\)/i, "").replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();

/* 1) club → artículo del entrenador (enlace del infobox) */
const coachOf = {};
// Nombre ya limpio (sin "(interino)", fechas…) de las plantillas publicadas (club-squads/3-build).
const builtSquads = {};
const cleanCoachOf = (iso, club) => {
  const f = path.join(ROOT, `src/features/country/data/squads/${iso.toLowerCase()}.json`);
  builtSquads[iso] ??= fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, "utf8")) : {};
  return builtSquads[iso][club]?.coach ?? null;
};
for (const [key, v] of Object.entries(squads)) {
  if (!v?.coach) continue;
  const [iso0, club0] = key.split("|");
  const cleanCoach = cleanCoachOf(iso0, club0);
  if (!cleanCoach) continue;
  const title = decodeURIComponent(v.wiki.split("/wiki/")[1]).replace(/_/g, " ");
  const wt = pages[title]?.wt ?? "";
  const m = wt.match(/\|\s*(?:manager|coach|head coach)\s*=\s*([^\n]*)/i);
  const link = m?.[1].match(/\[\[([^|\]]+)(?:\|([^\]]+))?\]\]/);
  coachOf[key] = { name: cleanCoach, article: link ? link[1].trim() : null };
}

/* 1b) entrenadores sin enlace en el infobox: búsqueda en Wikipedia por nombre.
   Se acepta el resultado solo si su título contiene todas las palabras del
   nombre y el artículo es una biografía de fútbol (se valida en el paso 3b). */
const norm = (s) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const found = await cached("coach-search", async () => {
  const out = {};
  for (const [key, c] of Object.entries(coachOf)) {
    if (c.article) continue;
    const j = await wp({ action: "query", list: "search", srsearch: `${c.name} football manager`, srlimit: "5", srnamespace: "0" });
    const words = norm(c.name).split(/[\s-]+/).filter((w) => w.length > 1);
    const hit = (j.query?.search ?? []).find((r) => { const t = norm(r.title.replace(/\s*\(.*\)$/, "")); return words.every((w) => t.includes(w)); });
    if (hit) out[key] = hit.title;
    await sleep(120);
  }
  return out;
});
for (const [key, title] of Object.entries(found)) { coachOf[key].article = title; coachOf[key].searched = true; }

/* 2) artículos → Wikidata */
const titles = [...new Set(Object.values(coachOf).map((c) => c.article).filter(Boolean))];
const qids = await cached("coach-qids", async () => {
  const out = {};
  for (const batch of chunks(titles)) {
    const j = await wp({ action: "query", prop: "pageprops", ppprop: "wikibase_item", redirects: "1", titles: batch.join("|") });
    const back = {};
    for (const r of [...(j.query.normalized ?? []), ...(j.query.redirects ?? [])]) back[r.to] = [...(back[r.to] ?? []), r.from];
    for (const p of j.query.pages) {
      const q = p.pageprops?.wikibase_item;
      if (!q || p.missing) continue;
      out[p.title] = { q, title: p.title };
      for (const a of back[p.title] ?? []) { out[a] = out[p.title]; for (const b of back[a] ?? []) out[b] = out[p.title]; }
    }
    await sleep(150);
  }
  return out;
});
const entities = await cached("coach-entities", async () => {
  const out = {};
  for (const batch of chunks([...new Set(Object.values(qids).map((x) => x.q))])) {
    const j = await wd({ action: "wbgetentities", ids: batch.join("|"), props: "claims" });
    Object.assign(out, j.entities ?? {});
    await sleep(200);
  }
  return out;
});

/* 3) etiquetas de los elementos referenciados (equipos, lugares, países, posiciones) */
const ref = (c) => c?.mainsnak?.datavalue?.value?.id;
const refIds = new Set();
for (const e of Object.values(entities)) for (const p of ["P19", "P27", "P413", "P6087", "P54"]) for (const c of e.claims?.[p] ?? []) if (ref(c)) refIds.add(ref(c));
const labels = await cached("labels", async () => {
  const out = {};
  for (const batch of chunks([...refIds])) {
    const j = await wd({ action: "wbgetentities", ids: batch.join("|"), props: "labels", languages: "en" });
    for (const [id, e] of Object.entries(j.entities ?? {})) out[id] = e.labels?.en?.value ?? null;
    await sleep(200);
  }
  return out;
});

/* 3b) infobox "football biography" del artículo: trayectoria con años (más completa que Wikidata) */
const bios = await cached("coach-bios", async () => {
  const out = {};
  const arts = [...new Set(Object.values(qids).map((x) => x.title))];
  for (const batch of chunks(arts)) {
    const j = await wp({ action: "query", prop: "revisions", rvprop: "content", rvslots: "main", titles: batch.join("|") });
    for (const p of j.query.pages) out[p.title] = p.revisions?.[0]?.slots?.main?.content ?? "";
    await sleep(200);
  }
  return out;
});
const plain = (s) => String(s ?? "")
  .replace(/<!--[\s\S]*?-->/g, "").replace(/<ref[^>]*\/>/gi, "").replace(/<ref[\s\S]*?<\/ref>/gi, "")
  .replace(/\{\{\s*(?:nowrap|small)\s*\|([^{}]*)\}\}/gi, "$1").replace(/\{\{\s*sortname\s*\|([^|}]*)\|([^|}]*)[^}]*\}\}/gi, "$1 $2")
  .replace(/\[\[(?:[^|\]]*\|)?([^\]]*)\]\]/g, "$1").replace(/\{\{[^{}]*\}\}/g, "").replace(/'''?|→|\(loan\)/g, "")
  .replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
const yearsOf = (s) => {
  const m = plain(s).match(/(\d{4})\s*(?:[–-]\s*(\d{4})?)?/);
  if (!m) return [null, null];
  return [Number(m[1]), m[2] ? Number(m[2]) : /[–-]\s*$/.test(plain(s)) ? null : Number(m[1])];
};
const bioCareer = (wt, prefix) => {
  const out = [];
  for (let i = 1; i <= 40; i++) {
    // línea completa: los enlaces [[Club|Nombre]] llevan "|" dentro
    const line = wt.match(new RegExp("\\|\\s*" + prefix + "clubs" + i + "\\s*=\\s*([^\\n]*)", "i"))?.[1];
    const club = line == null ? null : plain(line).split("|")[0];
    if (club == null) { if (i > 3) break; continue; }
    const yrs = wt.match(new RegExp("\\|\\s*" + prefix + "years" + i + "\\s*=\\s*([^\\n|]*)", "i"))?.[1];
    const name = plain(club);
    if (!name || !/\p{L}/u.test(name)) continue;
    const [from, to] = yearsOf(yrs);
    out.push([name, from, to]);
  }
  return out;
};

/* 4) salida */
const year = (c, p) => c.qualifiers?.[p]?.[0]?.datavalue?.value?.time?.match(/^\+?(\d{4})/)?.[1] ?? null;
const stints = (e, p) => (e.claims?.[p] ?? [])
  .filter((c) => c.rank !== "deprecated" && labels[ref(c)])
  .map((c) => [labels[ref(c)], year(c, "P580") ? Number(year(c, "P580")) : null, year(c, "P582") ? Number(year(c, "P582")) : null])
  .sort((a, b) => (a[1] ?? 9999) - (b[1] ?? 9999));
const out = {};
let withWiki = 0, withBirth = 0, withCareer = 0;
for (const [key, c] of Object.entries(coachOf)) {
  const [iso, club] = key.split("|");
  let hit = c.article ? qids[c.article] : null;
  // artículo encontrado por búsqueda: solo si es la biografía de un futbolista/entrenador
  if (hit && c.searched && !/\{\{\s*Infobox football biography/i.test(bios[hit.title] ?? "")) hit = null;
  const e = hit ? entities[hit.q] : null;
  const rec = { name: c.name };
  if (e) {
    withWiki++;
    rec.wiki = hit.title;
    const born = e.claims?.P569?.[0]?.mainsnak?.datavalue?.value;
    if (born && born.precision >= 9) { rec.born = born.time.replace(/^\+/, "").slice(0, born.precision >= 11 ? 10 : 4); withBirth++; }
    const one = (p) => labels[ref(e.claims?.[p]?.[0])] ?? null;
    if (one("P19")) rec.birthPlace = one("P19");
    // Nacionalidad deportiva: país por el que compite (P1532) o selección en la que jugó;
    // si no, la ciudadanía africana (P27) o la primera.
    const nats = (e.claims?.P27 ?? []).map((x) => labels[ref(x)]).filter(Boolean);
    const sport = labels[ref(e.claims?.P1532?.[0])];
    const wt = bios[hit.title] ?? "";
    const nationalTeam = [...wt.matchAll(/\|\s*nationalteam\d+\s*=\s*([^\n]*)/gi)]
      .map((m) => plain(m[1]).split("|")[0].replace(/\s+(?:national\b.*|U-?\d+|under-\d+.*|B|A')$/i, "").trim())
      .find((n) => AFRICAN.has(n));
    const nat = sport ?? nationalTeam ?? nats.find((n) => AFRICAN.has(n)) ?? nats[0];
    if (nat) rec.nationality = nat;
    if (one("P413")) rec.position = one("P413");
    const bioCoached = bioCareer(wt, "manager"), bioPlayed = bioCareer(wt, "");
    // la trayectoria del infobox es la más completa; Wikidata si el infobox no la tiene
    const coached = bioCoached.length ? bioCoached : stints(e, "P6087");
    const played = bioPlayed.length ? bioPlayed : stints(e, "P54");
    if (coached.length) { rec.coached = coached; withCareer++; }
    if (played.length) rec.played = played;
  }
  (out[iso] ??= {})[clubSlug(club)] = rec;
}
fs.writeFileSync(path.join(ROOT, "src/features/coaching/data/clubCoaches.json"), JSON.stringify(out) + "\n");
console.log({ coaches: Object.keys(coachOf).length, withWiki, withBirth, withCareer });
