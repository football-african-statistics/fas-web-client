// Academias de fútbol africanas en Wikipedia: búsqueda por país + categorías,
// validación del artículo y extracción de datos (ciudad, fundación, fundador,
// web, sexo según el texto).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
const { AFRICA_COUNTRY_LIST } = await import(pathToFileURL(path.resolve("src/features/map/data/africaCountries.js")).href);
const OUT = process.env.OUT_DIR ?? fileURLToPath(new URL(".cache", import.meta.url));
fs.mkdirSync(OUT, { recursive: true });
const UA = { "User-Agent": "FAS-web-client data import (contact: vizmar.vizcaino@gmail.com)" };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const api = async (p) => {
  for (let i = 0; i < 4; i++) {
    const res = await fetch("https://en.wikipedia.org/w/api.php?" + new URLSearchParams({ format: "json", formatversion: "2", ...p }), { headers: UA });
    if (res.ok) return res.json();
    await sleep(1500 * (i + 1));
  }
  throw new Error("api");
};

// Nombres alternativos de los países (y ciudades inequívocas) tal como aparecen en los artículos.
const ALIASES = {
  CI: ["Ivory Coast", "Côte d'Ivoire", "Cote d'Ivoire", "Abidjan"], CD: ["DR Congo", "Democratic Republic of the Congo", "Kinshasa", "Lubumbashi"],
  CG: ["Republic of the Congo", "Brazzaville"], CV: ["Cape Verde", "Cabo Verde"], GM: ["The Gambia", "Gambia"], SZ: ["Eswatini", "Swaziland"],
  ST: ["São Tomé", "Sao Tome"], ZA: ["South Africa", "Johannesburg", "Cape Town", "Pretoria", "Durban"], SS: ["South Sudan"],
  CF: ["Central African Republic"], GQ: ["Equatorial Guinea"], GW: ["Guinea-Bissau"], NG: ["Lagos", "Abuja"], GH: ["Accra", "Kumasi"],
  SN: ["Dakar"], MA: ["Morocco", "Casablanca", "Rabat"], EG: ["Cairo"], KE: ["Nairobi"], UG: ["Kampala"], TZ: ["Dar es Salaam"],
  CM: ["Yaoundé", "Douala"], ML: ["Bamako"], BF: ["Ouagadougou"],
};
const countryTerms = AFRICA_COUNTRY_LIST.map((c) => ({ iso: c.iso, terms: [c.name, ...(ALIASES[c.iso] ?? [])] }));
const ALL_TERMS = countryTerms.flatMap(({ iso, terms }) => terms.map((t) => ({ iso, t }))).sort((a, b) => b.t.length - a.t.length);
const esc = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Países mencionados como palabra completa; cada mención cuenta solo para el término más largo. */
const countriesIn = (text) => {
  let rest = String(text ?? "");
  const score = {};
  for (const { iso, t } of ALL_TERMS) {
    const re = new RegExp(`(^|[^\\p{L}])${esc(t)}(?![\\p{L}])`, "gu");
    const n = (rest.match(re) ?? []).length;
    if (n) { score[iso] = (score[iso] ?? 0) + n; rest = rest.replace(re, "$1 "); }
  }
  return Object.entries(score).sort((a, b) => b[1] - a[1]).map(([iso]) => iso);
};

const clean = (s) => String(s ?? "")
  .replace(/<ref[^>]*\/>/gi, "").replace(/<ref[\s\S]*?<\/ref>/gi, "").replace(/<!--[\s\S]*?-->/g, "")
  .replace(/\{\{\s*(?:url|URL)\s*\|\s*([^|}]+)[^}]*\}\}/g, "$1")
  .replace(/\{\{\s*(?:start date and age|start date|birth date)[^|}]*\|\s*(\d{4})[^}]*\}\}/gi, "$1")
  .replace(/\{\{[^{}]*\}\}/g, "").replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, "$1").replace(/\[(https?:\/\/\S+)(?:\s[^\]]*)?\]/g, "$1")
  .replace(/'''?/g, "").replace(/<br\s*\/?>/gi, ", ").replace(/<[^>]+>/g, "").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();

/** Introducción: el texto anterior al primer título, sin plantillas (infobox incluida). */
const leadOf = (wt) => {
  let body = wt.split(/\n==[^=]/)[0];
  for (let k = 0; k < 8; k++) body = body.replace(/\{\{[^{}]*\}\}/g, "");
  return clean(body);
};
/** Solo el bloque del infobox (las citas también tienen "|location=" o "|url="). */
const infoboxOf = (wt) => {
  const start = wt.search(/{{s*Infobox/i);
  if (start < 0) return "";
  let depth = 0;
  for (let i = start; i < wt.length - 1; i++) {
    if (wt[i] === "{" && wt[i + 1] === "{") { depth++; i++; } else if (wt[i] === "}" && wt[i + 1] === "}") { depth--; i++; if (depth === 0) return wt.slice(start, i + 1); }
  }
  return wt.slice(start);
};
const field = (wtFull, names) => {
  const wt = infoboxOf(wtFull);
  for (const n of names) {
    const m = wt.match(new RegExp(`\\|\\s*${n}\\s*=([^\\n]*)`, "i"));
    if (m) { const v = clean(m[1].replace(/\|\s*[a-z_ ]+\s*=.*$/i, "")); if (v) return v; }
  }
  return null;
};

/* 1) candidatos: categorías + búsqueda por país + academias conocidas */
const fromCats = JSON.parse(fs.readFileSync(OUT + "/candidates.json", "utf8")).map((c) => c.title);
const candidates = new Set(fromCats);
for (const { terms } of countryTerms) {
  for (const q of [`"football academy" ${terms[0]}`, `academy football ${terms[0]} youth players`]) {
    const j = await api({ action: "query", list: "search", srsearch: q, srlimit: "30", srnamespace: "0" });
    for (const r of j.query?.search ?? []) if (/acad[eé]m|academia|college|centre de formation|school of football|football school/i.test(r.title)) candidates.add(r.title);
    await sleep(120);
  }
}
for (const t of ["Right to Dream Academy", "Génération Foot", "Diambars FC", "Aspire Academy (Senegal)", "ASEC Mimosas", "Salitas FC", "Planète Champion", "JS Centre Salif Keita", "Ecofoot Katumbi", "Olé Football Academy", "Ascent Academy", "Football College Abuja", "Kaizer Chiefs Development", "WAFA SC"]) candidates.add(t);

/*
 * Revisadas a mano: el filtro automático las rechaza (ubicación solo con la liga,
 * introducción sin "football"…) pero su introducción confirma que son academias
 * africanas. Se aceptan con el país (y sede) indicados.
 */
const FORCE = {
  "Academia de Futebol de Angola": { iso: "AO", city: "Luanda" },
  "Rays of Grace Academy": { iso: "UG", city: "Njeru" },
  "Ascent Academy": { iso: "MW" },
  "Mamelodi Sundowns Academy": { iso: "ZA", city: "Pretoria", gender: "M" },
  "JMG Academy": { iso: "ML" }, // red con sedes en Mali, Costa de Marfil y Ghana (3-build la reparte)
};
for (const t of Object.keys(FORCE)) candidates.add(t);

/* ---------- divisiones, categorías y plantilla ---------- */
const COUNTRY_WORDS = new RegExp(`(national|${AFRICA_COUNTRY_LIST.map((c) => esc(c.name)).join("|")}|nigerian|ghanaian|senegalese|cameroonian|ivorian|moroccan|egyptian|kenyan|ugandan|south african)`, "i");
/** Categorías por edad de la academia: Uxx que no se refieren a selecciones ni torneos internacionales. */
const ageGroupsOf = (wt) => {
  const text = wt.replace(/<ref[^>]*\/>/gi, "").replace(/<ref[\s\S]*?<\/ref>/gi, "");
  const set = new Set();
  for (const m of text.matchAll(/\b(?:U|Under)[- ]?(1[0-9]|2[0-3])s?\b(.{0,40})/gi)) {
    const before = text.slice(Math.max(0, m.index - 30), m.index);
    if (/world cup|national|africa|afcon|cup of nations|championship|wafu|cosafa|cecafa|olympic|qualif|international|games|tournament/i.test(m[2])) continue;
    if (COUNTRY_WORDS.test(before)) continue;
    set.add(Number(m[1]));
  }
  for (const h of text.matchAll(/^==+\s*([^=]+?)\s*==+/gm)) for (const m of h[1].matchAll(/\bU-?(1[0-9]|2[0-3])\b/gi)) set.add(Number(m[1]));
  return [...set].sort((a, b) => a - b);
};
/** Competiciones del infobox (`league`), una por línea/<br>. */
const leaguesOf = (wt) => {
  const box = infoboxOf(wt);
  const m = box.match(/\|\s*league\s*=([^\n]*)/i);
  if (!m) return [];
  return m[1].replace(/<ref[^>]*\/>/gi, "").replace(/<ref[\s\S]*?<\/ref>/gi, "")
    .split(/<br\s*\/?>/i).map((x) => clean(x).replace(/\|+\s*$/, "").trim()).filter((x) => x && !/[|=]/.test(x));
};
const parseParams = (body) => {
  const out = {}; let depth = 0, buf = "";
  const flush = () => { const eq = buf.indexOf("="); if (eq > 0) out[buf.slice(0, eq).trim().toLowerCase()] = buf.slice(eq + 1).trim(); buf = ""; };
  for (let i = 0; i < body.length; i++) {
    const c = body[i], n = body[i + 1];
    if ((c === "[" && n === "[") || (c === "{" && n === "{")) { depth++; buf += c + n; i++; continue; }
    if ((c === "]" && n === "]") || (c === "}" && n === "}")) { depth--; buf += c + n; i++; continue; }
    if (c === "|" && depth === 0) { flush(); continue; }
    buf += c;
  }
  flush();
  return out;
};
/** Plantilla actual ({{Fs player}} de la primera sección de plantilla). */
const squadOf = (wt) => {
  const heads = [...wt.matchAll(/^(={2,4})\s*([^=\n]+?)\s*\1\s*$/gm)];
  const idx = heads.findIndex((h) => /squad|players/i.test(h[2]) && !/(former|notable|loan|retired|national team|representants)/i.test(h[2]));
  if (idx < 0) return [];
  const next = heads.slice(idx + 1).find((h) => h[1].length <= heads[idx][1].length);
  const section = wt.slice(heads[idx].index, next ? next.index : wt.length);
  const players = [];
  for (const m of section.matchAll(/\{\{\s*(?:Fs player|Football squad player)\s*\|/gi)) {
    let depth = 1, i = m.index + m[0].length;
    for (; i < section.length - 1 && depth > 0; i++) {
      if (section[i] === "{" && section[i + 1] === "{") { depth++; i++; } else if (section[i] === "}" && section[i + 1] === "}") { depth--; if (depth === 0) break; i++; }
    }
    const p = parseParams(section.slice(m.index + m[0].length, i));
    const name = clean(p.name);
    if (!name || /[|=]/.test(name)) continue;
    const pos = { GK: "GK", DF: "DF", MF: "MF", FW: "FW" }[String(clean(p.pos)).toUpperCase()] ?? null;
    players.push([clean(p.no) || null, pos, clean(p.nat) || null, name]);
  }
  const seen = new Set();
  return players.filter((r) => (seen.has(r[3]) ? false : seen.add(r[3])));
};
console.log("candidates:", candidates.size);

/* 2) descargar */
const titles = [...candidates];
const pages = [];
for (let i = 0; i < titles.length; i += 50) {
  const j = await api({ action: "query", prop: "revisions", rvprop: "content|timestamp", rvslots: "main", titles: titles.slice(i, i + 50).join("|"), redirects: "1" });
  for (const p of j.query?.pages ?? []) {
    if (p.missing) continue;
    const wt = p.revisions?.[0]?.slots?.main?.content ?? "";
    pages.push({ title: p.title, wt, ts: p.revisions?.[0]?.timestamp ?? null, lead: leadOf(wt) });
  }
  await sleep(300);
}

/* 3) validar y extraer */
const result = [];
const rejected = [];
const seenTitles = new Set();
for (const p of pages) {
  if (seenTitles.has(p.title)) continue;
  seenTitles.add(p.title);
  const reason =
    /\{\{\s*Infobox (football biography|person|golf|rugby|basketball|cricket|tennis)/i.test(p.wt) ? "not-academy-infobox"
    : /^#REDIRECT/i.test(p.wt) ? "redirect"
    : !/football|soccer/i.test(p.lead) ? "not-football"
    : !/acad[eé]m|youth|develop|training|college|school/i.test(`${p.title} ${p.lead}`) ? "not-academy"
    : /\(.*players\)|^List of|season$|seasons$/i.test(p.title) ? "list-or-season"
    : null;
  const loc = ["city", "location", "ground", "country", "league", "address"].map((f) => field(p.wt, [f])).filter(Boolean).join(" · ");
  const fromLoc = loc ? countriesIn(loc) : [];
  const countries = fromLoc.length ? fromLoc : countriesIn(p.lead);
  const forced = FORCE[p.title];
  const why = forced ? null : reason
    ?? (loc && fromLoc.length === 0 && countriesIn(loc + " " + p.lead.slice(0, 300)).length === 0 ? `non-african (${loc.slice(0, 60)})` : null)
    ?? (countries.length === 0 ? "no-country" : null);
  if (why) { rejected.push(`${p.title}: ${why}`); continue; }

  // sexo: solo si el texto lo dice
  const girls = /\b(girls?|women'?s?|ladies|female)\b/i.test(`${p.title} ${p.lead}`);
  const boys = /\b(boys?|male)\b/i.test(p.lead);
  const onlyGirls = /\b(girls|ladies|women)\b/i.test(p.title);
  const gender = forced?.gender ?? (onlyGirls ? "F" : girls ? "mixed" : boys ? "M" : null);
  result.push({
    title: p.title,
    iso: forced?.iso ?? countries[0],
    city: forced && "city" in forced ? forced.city : field(p.wt, ["city", "location", "ground"]),
    leagues: leaguesOf(p.wt),
    ageGroups: ageGroupsOf(p.wt),
    squad: squadOf(p.wt),
    founded: (field(p.wt, ["founded", "established", "opened", "formation"]) ?? "").match(/\b(19|20)\d{2}\b/)?.[0] ?? null,
    founder: field(p.wt, ["founder", "owner", "chairman", "president"]),
    website: field(p.wt, ["website"]),
    gender,
    lead: p.lead.split(/(?<=\.)\s/).slice(0, 2).join(" ").slice(0, 400),
    wiki: `https://en.wikipedia.org/wiki/${encodeURIComponent(p.title.replace(/ /g, "_"))}`,
    revised: p.ts?.slice(0, 10) ?? null,
  });
}
fs.writeFileSync(OUT + "/academies.json", JSON.stringify(result, null, 1));
fs.writeFileSync(OUT + "/academies-rejected.txt", rejected.join("\n"));
console.log("accepted:", result.length, "rejected:", rejected.length);
const byIso = {}; for (const a of result) (byIso[a.iso] ??= []).push(`${a.title}${a.gender ? ` [${a.gender}]` : ""}`);
console.log(JSON.stringify(byIso, null, 0));
