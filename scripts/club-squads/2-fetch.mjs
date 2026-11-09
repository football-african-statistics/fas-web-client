// Paso 2: busca los clubes sin enlace, descarga los artículos (lotes de 50),
// valida que sean clubes de fútbol y extrae entrenador + plantilla actual.
// Salida: squads.json { "ISO|Club": { wiki, via, coach, squad[], revised } | null }
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL, fileURLToPath } from "node:url";

const ROOT = process.argv[2] ?? process.cwd();
const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), ".cache");
fs.mkdirSync(OUT, { recursive: true });
const { COUNTRY_LEAGUES } = await import(pathToFileURL(path.join(ROOT, "src/features/country/data/countryLeagues.js")).href);
const { AFRICA_COUNTRIES } = await import(pathToFileURL(path.join(ROOT, "src/features/map/data/africaCountries.js")).href);
const matches = JSON.parse(fs.readFileSync(path.join(OUT, "matches.json"), "utf8"));

const UA = "FAS-web-client data import (contact: vizmar.vizcaino@gmail.com)";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const api = async (params) => {
  const url = "https://en.wikipedia.org/w/api.php?" + new URLSearchParams({ format: "json", formatversion: "2", ...params });
  for (let i = 0; i < 5; i++) {
    const res = await fetch(url, { headers: { "User-Agent": UA } });
    if (res.ok) return res.json();
    await sleep(2000 * (i + 1));
  }
  throw new Error("API failed " + url.slice(0, 200));
};

const norm = (s) => String(s ?? "")
  .normalize("NFD").replace(/[̀-ͯ]/g, "")
  .toLowerCase().replace(/\(.*?\)/g, " ").replace(/[^a-z0-9]+/g, " ")
  .replace(/\b(fc|f c|sc|s c|ac|cf|club|football|soccer|sporting|de|du|la|le|les|al|el|the)\b/g, " ")
  .replace(/\s+/g, " ").trim();
const wordsIn = (name, title) => { const t = new Set(norm(title).split(" ")); const w = norm(name).split(" ").filter(Boolean); return w.length > 0 && w.every((x) => t.has(x)); };

const isClub = (wt) => /\{\{\s*Infobox\s+(football|soccer)\s+club/i.test(wt);

/* ---------- limpieza de wikitexto ---------- */
const clean = (s) => String(s ?? "")
  .replace(/<ref[^>]*\/>/gi, "").replace(/<ref[\s\S]*?<\/ref>/gi, "")
  .replace(/<!--[\s\S]*?-->/g, "")
  .replace(/\{\{\s*(nowrap|small|nobold|nobr)\s*\|([^{}]*)\}\}/gi, "$2")
  .replace(/\{\{\s*(sortname)\s*\|([^|}]*)\|([^|}]*)[^}]*\}\}/gi, "$2 $3")
  .replace(/\{\{[^{}]*\}\}/g, "")
  .replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, "$1")
  .replace(/'''?/g, "").replace(/<[^>]+>/g, "")
  .replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();

/** Valor de un campo del infobox, respetando enlaces/plantillas con "|". */
const infoboxField = (wt, names) => {
  const start = wt.search(/\{\{\s*Infobox\s+(football|soccer)\s+club/i);
  if (start < 0) return null;
  // recorrer hasta cerrar el infobox
  let depth = 0, i = start, end = wt.length;
  for (; i < wt.length - 1; i++) {
    if (wt[i] === "{" && wt[i + 1] === "{") { depth++; i++; } else if (wt[i] === "}" && wt[i + 1] === "}") { depth--; i++; if (depth === 0) { end = i; break; } }
  }
  const box = wt.slice(start, end);
  for (const name of names) {
    const re = new RegExp(`\\|\\s*${name}\\s*=([^\\n]*)`, "i");
    const m = box.match(re);
    if (m) {
      // cortar en el siguiente "| campo =" de la misma línea si lo hubiera
      const v = clean(m[1].replace(/\|\s*[a-z_ ]+\s*=.*$/i, ""));
      if (v) return v;
    }
  }
  return null;
};

/** Sección de plantilla actual: desde el título que contiene "squad" hasta el siguiente título del mismo nivel o superior. */
const squadSection = (wt) => {
  const heads = [...wt.matchAll(/^(={2,4})\s*([^=\n]+?)\s*\1\s*$/gm)];
  const idx = heads.findIndex((h) => /(current|first[- ]team|senior)?\s*squad|players/i.test(h[2]) && !/(former|notable|loan|youth|reserve|women|retired|famous|historic|past)/i.test(h[2]));
  if (idx < 0) return null;
  const level = heads[idx][1].length;
  const from = heads[idx].index;
  const next = heads.slice(idx + 1).find((h) => h[1].length <= level || /(loan|out on|reserve|youth|academy|staff|technical|management|retired|former|notable)/i.test(h[2]));
  return wt.slice(from, next ? next.index : wt.length);
};

const POS = { GK: "GK", DF: "DF", MF: "MF", FW: "FW" };
const parseParams = (body) => {
  const out = {}; let depth = 0, buf = "", key = null;
  const flush = () => { const p = buf; const eq = p.indexOf("="); if (eq > 0 && depth === 0) out[p.slice(0, eq).trim().toLowerCase()] = p.slice(eq + 1).trim(); buf = ""; };
  for (let i = 0; i < body.length; i++) {
    const c = body[i], n = body[i + 1];
    if ((c === "[" && n === "[") || (c === "{" && n === "{")) { depth++; buf += c + n; i++; continue; }
    if ((c === "]" && n === "]") || (c === "}" && n === "}")) { depth--; buf += c + n; i++; continue; }
    if (c === "|" && depth === 0) { flush(); continue; }
    buf += c;
  }
  flush(); void key;
  return out;
};
const parseSquad = (section) => {
  if (!section) return [];
  const players = [];
  for (const m of section.matchAll(/\{\{\s*(?:Fs player|Football squad player|fs player2?)\s*\|/gi)) {
    // extraer el cuerpo de la plantilla con anidamiento
    let depth = 1, i = m.index + m[0].length;
    for (; i < section.length - 1 && depth > 0; i++) {
      if (section[i] === "{" && section[i + 1] === "{") { depth++; i++; } else if (section[i] === "}" && section[i + 1] === "}") { depth--; if (depth === 0) break; i++; }
    }
    const p = parseParams(section.slice(m.index + m[0].length, i));
    const name = clean(p.name);
    if (!name) continue;
    players.push({
      no: clean(p.no) || null,
      pos: POS[String(clean(p.pos)).toUpperCase()] ?? (clean(p.pos) || null),
      nat: clean(p.nat) || null,
      name,
      ...(/captain|\(c\)|vice/i.test(p.other ?? "") ? { role: /vice/i.test(p.other) ? "vice-captain" : "captain" } : {}),
    });
  }
  // sin duplicados (algunas páginas repiten la tabla)
  const seen = new Set();
  return players.filter((pl) => { const k = pl.name; if (seen.has(k)) return false; seen.add(k); return true; });
};

/* ---------- 1) buscar los clubes sin enlace ---------- */
const keys = Object.keys(matches);
const unmatched = keys.filter((k) => !matches[k]);
let found = 0;
for (const k of unmatched) {
  const [iso, name] = k.split("|");
  const country = AFRICA_COUNTRIES[iso]?.name ?? "";
  const j = await api({ action: "query", list: "search", srsearch: `${name} football club ${country}`, srlimit: "5", srnamespace: "0" });
  const hit = (j.query?.search ?? []).find((r) => wordsIn(name, r.title));
  if (hit) { matches[k] = { title: hit.title, via: "search" }; found++; }
  await sleep(150);
}
console.log(`search found ${found}/${unmatched.length}`);

/* ---------- 2) descargar artículos en lotes ---------- */
const titles = [...new Set(Object.values(matches).filter(Boolean).map((v) => v.title))];
const pages = {};
for (let i = 0; i < titles.length; i += 50) {
  const batch = titles.slice(i, i + 50);
  const j = await api({ action: "query", prop: "revisions", rvprop: "content|timestamp", rvslots: "main", titles: batch.join("|"), redirects: "1" });
  const alias = {};
  for (const r of j.query?.normalized ?? []) alias[r.from] = r.to;
  for (const r of j.query?.redirects ?? []) alias[r.from] = r.to;
  const byTitle = Object.fromEntries((j.query?.pages ?? []).map((p) => [p.title, p]));
  for (const t of batch) {
    let final = t; for (let h = 0; h < 3 && alias[final]; h++) final = alias[final];
    const p = byTitle[final];
    if (p && !p.missing) pages[t] = { title: p.title, wt: p.revisions?.[0]?.slots?.main?.content ?? "", ts: p.revisions?.[0]?.timestamp ?? null };
  }
  process.stdout.write(`${Math.min(i + 50, titles.length)}/${titles.length} `);
  await sleep(400);
}

/* ---------- 3) extraer ---------- */
const result = {};
const stats = { clubs: 0, notClub: 0, coach: 0, squad: 0, players: 0 };
for (const k of keys) {
  const m = matches[k];
  const page = m && pages[m.title];
  if (!page || !isClub(page.wt)) { if (page) stats.notClub++; result[k] = null; continue; }
  stats.clubs++;
  const coach = infoboxField(page.wt, ["manager", "head coach", "headcoach", "coach"]);
  const squad = parseSquad(squadSection(page.wt));
  if (coach) stats.coach++;
  if (squad.length >= 11) { stats.squad++; stats.players += squad.length; }
  result[k] = {
    wiki: `https://en.wikipedia.org/wiki/${encodeURIComponent(page.title.replace(/ /g, "_"))}`,
    via: m.via,
    coach: coach || null,
    squad: squad.length >= 11 ? squad : [],
    revised: page.ts ? page.ts.slice(0, 10) : null,
  };
}
fs.writeFileSync(path.join(OUT, "squads.json"), JSON.stringify(result, null, 1));
fs.writeFileSync(path.join(OUT, "matches-final.json"), JSON.stringify(matches, null, 1));
console.log("\n", stats);
