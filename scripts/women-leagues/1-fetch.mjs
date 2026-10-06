// Ligas femeninas de los 54 países africanos desde Wikipedia / Wikidata.
// 1. Candidatos por país: ligas femeninas de Wikidata (P2094 = fútbol
//    femenino), la categoría "Women's association football leagues in Africa"
//    y el buscador de Wikipedia ("<país> women's football league").
// 2. Validación: ficha "Infobox football league" cuyo país (o título) es el del
//    país, título de liga femenina y no una temporada, copa o club.
// 3. Datos: nombre, logo (public/logos/women/<iso>.png), fundación, nº de
//    equipos, campeón actual y lista de clubes de la sección de equipos.
// Salida: src/features/women/data/womenLeagues.json
//   { ISO: { name, wiki, founded?, teamsCount?, champion?, logo?, teams: [[club, ciudad?]] } }
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const { AFRICA_COUNTRY_LIST } = await import(pathToFileURL(path.resolve("src/features/map/data/africaCountries.js")).href);
const { COUNTRY_LEAGUES } = await import(pathToFileURL(path.resolve("src/features/country/data/countryLeagues.js")).href);
const UA = { "User-Agent": "FAS-web-client data import (contact: vizmar.vizcaino@gmail.com)" };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const api = async (p) => {
  for (let i = 0; i < 5; i++) {
    const r = await fetch("https://en.wikipedia.org/w/api.php?" + new URLSearchParams({ format: "json", formatversion: "2", ...p }), { headers: UA }).catch(() => null);
    if (r?.ok) return r.json();
    await sleep(1500 * (i + 1));
  }
  throw new Error("api");
};
const WIKI_NAME = { CI: "Ivory Coast", CD: "DR Congo", CG: "Republic of the Congo", CV: "Cape Verde", GM: "Gambia", ST: "São Tomé and Príncipe", SZ: "Eswatini" };
const DEMONYM = {
  DZ: "Algerian", AO: "Angolan", BJ: "Benin", BW: "Botswana", BF: "Burkinabé", BI: "Burundi", CM: "Cameroon", CV: "Cape Verde", CF: "Central African", TD: "Chad",
  KM: "Comoros", CG: "Congo", CD: "Congolese", CI: "Ivorian", DJ: "Djibouti", EG: "Egyptian", GQ: "Equatoguinean", ER: "Eritrean", SZ: "Eswatini", ET: "Ethiopian",
  GA: "Gabonese", GM: "Gambian", GH: "Ghana", GN: "Guinean", GW: "Guinea-Bissau", KE: "Kenyan", LS: "Lesotho", LR: "Liberian", LY: "Libyan", MG: "Malagasy",
  MW: "Malawi", ML: "Malian", MR: "Mauritanian", MU: "Mauritian", MA: "Moroccan", MZ: "Mozambican", NA: "Namibian", NE: "Nigerien", NG: "Nigeria", RW: "Rwanda",
  ST: "São Tomé", SN: "Senegalese", SC: "Seychelles", SL: "Sierra Leone", SO: "Somali", ZA: "South African", SS: "South Sudan", SD: "Sudanese", TZ: "Tanzanian", TG: "Togolese",
  TN: "Tunisian", UG: "Ugandan", ZM: "Zambian", ZW: "Zimbabwean",
};
// Otros nombres del país en títulos y fichas.
const ALIASES = { CI: "Côte d'Ivoire", CV: "Cabo Verde", CD: "Democratic Republic of the Congo", SZ: "Swaziland", GM: "The Gambia", ZA: "SAFA", NG: "NWFL" };
const WOMEN = /women|féminin|feminin|ladies|female|girls|\bNWFL\b|\bWPL\b|Hollywoodbets Super League|Super League Féminine/i;
const NOT_LEAGUE = /^\d{4}|season|\bcup\b|national (football|soccer) team|F\.C\.$|\bFC\b$|list of|awards|qualification/i;
const FILE = String.raw`(?:\[\[[^:\]|]+:)?([^|\]\n{}<=]+\.(?:svg|png|jpe?g|gif))`;
const strip = (s) => String(s ?? "").replace(/\{\{\s*(?:nowrap|nobr)\s*\|([^{}]*)\}\}/gi, "$1").replace(/\{\{\s*flag(?:icon|country)?\s*\|([^|}]+)[^}]*\}\}/gi, "$1").replace(/<ref[\s\S]*?(<\/ref>|\/>)/g, "").replace(/\{\{[^{}]*\}\}/g, "").replace(/\[\[(?:[^|\]]*\|)?([^\]]+)\]\]/g, "$1").replace(/'''?/g, "").replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
const field = (box, names) => {
  // [ \t]: un campo vacío no debe tomar la línea siguiente.
  const m = box.match(new RegExp(String.raw`\|[ \t]*(?:${names})[ \t]*=[ \t]*([^\n]*)`, "i"));
  return m ? strip(m[1]) || null : null;
};

/* 1) candidatos */
const candidates = Object.fromEntries(AFRICA_COUNTRY_LIST.map((c) => [c.iso, new Set()]));
// Wikidata
{
  const q = `SELECT ?iso ?article WHERE {
    ?league wdt:P31/wdt:P279* wd:Q15991303 ; wdt:P17 ?country .
    { ?league wdt:P2094 wd:Q606060 } UNION { ?league wdt:P2094/wdt:P279* wd:Q606060 }
    ?country wdt:P30 wd:Q15 ; wdt:P297 ?iso .
    ?article schema:about ?league ; schema:isPartOf <https://en.wikipedia.org/> }`;
  const r = await fetch("https://query.wikidata.org/sparql?format=json&query=" + encodeURIComponent(q), { headers: { ...UA, Accept: "application/sparql-results+json" } });
  for (const b of (await r.json()).results.bindings) candidates[b.iso.value]?.add(decodeURIComponent(b.article.value.split("/wiki/")[1]).replace(/_/g, " "));
}
// Buscador de Wikipedia
for (const c of AFRICA_COUNTRY_LIST) {
  const name = WIKI_NAME[c.iso] ?? c.name;
  for (const q of [`${name} women's football league`, `${DEMONYM[c.iso] ?? name} women's premier league`, ...(ALIASES[c.iso] ? [`${ALIASES[c.iso]} women's championship`] : [])]) {
    const j = await api({ action: "query", list: "search", srsearch: q, srlimit: "8" });
    for (const s of j.query.search) if (WOMEN.test(s.title) && !NOT_LEAGUE.test(s.title)) candidates[c.iso].add(s.title);
    await sleep(150);
  }
}

/* 2) validación y datos */
const out = {};
const logos = {};
for (const c of AFRICA_COUNTRY_LIST) {
  const name = WIKI_NAME[c.iso] ?? c.name;
  const titles = [...candidates[c.iso]];
  if (!titles.length) continue;
  const j = await api({ action: "query", prop: "revisions", rvprop: "content", rvslots: "main", titles: titles.join("|"), redirects: "1" });
  const pages = j.query.pages.filter((p) => p.revisions);
  const scored = pages.map((p) => {
    const wt = p.revisions[0].slots.main.content;
    const box = wt.slice(0, 6000);
    const isLeague = /\{\{\s*Infobox (football|soccer) (league|competition)/i.test(box);
    const country = field(box, "country|countries") ?? "";
    // País exacto: "Guinea" no es "Guinea-Bissau" ni "Congo" la "DR Congo".
    const names = [name, DEMONYM[c.iso], ALIASES[c.iso]].filter(Boolean).join("|");
    const exact = (txt) => new RegExp(String.raw`(^|[^-\w])(${names})(?:n|an|ian|ean|ese|i)?(?![-\w])`, "i").test(txt)
      && !(c.iso === "CG" && /DR |Democratic/i.test(txt)) && !(c.iso === "GN" && /Bissau/i.test(txt));
    const okCountry = exact(country) || exact(p.title);
    const tier = field(box, "level|tier|pyramid");
    const score = (isLeague ? 4 : 0) + (okCountry ? 4 : 0) + (WOMEN.test(p.title) ? 2 : 0) + (/premier|super|elite|championship|ligue 1|division 1|d1/i.test(p.title) ? 1 : 0) - (/division (one|two|2)|d2|second/i.test(p.title) ? 3 : 0) - (/provincial|regional|reserve|U-?\d\d/i.test(p.title) ? 4 : 0) - (tier && /2|two/.test(tier) ? 3 : 0);
    return { p, wt, box, isLeague, okCountry, score };
  }).filter((x) => x.isLeague && x.okCountry && WOMEN.test(x.p.title + " " + (field(x.box, "name") ?? ""))).sort((a, b) => b.score - a.score);
  const best = scored[0];
  if (!best) continue;
  const { p, wt, box } = best;
  // Equipos: sección "Clubs/Teams/Current clubs/Participants"; primer enlace de cada fila o viñeta.
  const sec = wt.split(/\n(?===[^=])/).find((s) => /^==\s*(current )?(clubs|teams|participants|member clubs|current teams|\d{4}.{0,6} (clubs|teams))\s*==/i.test(s.trim())) ?? "";
  const teams = [];
  // También la primera tabla con cabecera "Club"/"Team" del artículo (primer enlace de cada fila).
  const table = (wt.match(/\{\|[\s\S]*?\n\|\}/g) ?? []).find((tb) => /^\s*!.*\b(club|team|équipe)s?\b/im.test(tb)) ?? "";
  const rows = table.split(/\n\|-/).slice(1).map((r) => `| ${r.replace(/\n/g, " ")}`);
  for (const line of [...sec.split("\n"), ...rows]) {
    const m = line.match(/^\s*(?:\||\*|#)\s*(?:[^[\n]*?)\[\[([^|\]]+)(?:\|([^\]]+))?\]\]/);
    if (!m) continue;
    const label = strip(m[2] ?? m[1]);
    if (!label || /^(File|Image|Category)/i.test(m[1]) || label.length > 48 || /^\d/.test(label)) continue;
    if (/stadium|region|province|city|state$/i.test(m[1])) continue;
    if (AFRICA_COUNTRY_LIST.some((x) => x.name === label)) continue;
    if (!teams.some(([t]) => t === label)) teams.push([label]);
  }
  // Fuera ciudades (tablas club | ciudad) y listas cortas, que suelen ser goleadoras o provincias.
  const cities = new Set((COUNTRY_LEAGUES[c.iso]?.leagues ?? []).flatMap((l) => l.teams.map(([, city]) => city)).filter(Boolean));
  const clubs = teams.filter(([t]) => !cities.has(t) && !/^(Marrekech|Laayoune|Ait Iaaza)$/i.test(t));
  teams.length = 0;
  if (clubs.length >= 8) teams.push(...clubs);
  const logoFile = (box.match(new RegExp(String.raw`\|\s*(?:logo|image|badge)\s*=\s*` + FILE, "i")) ?? [])[1];
  out[c.iso] = {
    // Nombre: el título del artículo (limpio); el de la ficha, como nombre comercial si es limpio y distinto.
    name: p.title,
    sponsorName: ((n) => (n && !/[|{}=]/.test(n) && /^[A-Z]/.test(n) && /league|championship|division|ligue|liga|campeonato|premier|super/i.test(n) && n !== p.title ? n : null))(field(box, "name")),
    wiki: `https://en.wikipedia.org/wiki/${encodeURIComponent(p.title.replace(/ /g, "_"))}`,
    founded: field(box, "founded")?.match(/\d{4}/)?.[0] ?? null,
    teamsCount: Number(field(box, "teams|number of teams")?.match(/\d+/)?.[0]) || null,
    champion: field(box, "champions|current champions|champion")?.replace(/\{\{\s*(?:nowrap|nobr)\s*\|/gi, "").replace(/[{}]/g, "").replace(/\(.*?\)/g, "").trim() || null,
    teams: teams.slice(0, 24),
  };
  if (logoFile && !/flag of/i.test(logoFile)) logos[c.iso] = logoFile.trim().replace(/_/g, " ");
  console.log(c.iso, "→", p.title, `(${teams.length} clubes)`, out[c.iso].champion ?? "");
  await sleep(200);
}

/* 3) logos */
for (const [iso, file] of Object.entries(logos)) {
  const j = await api({ action: "query", prop: "imageinfo", iiprop: "url", iiurlwidth: "128", titles: "File:" + file });
  const ii = j.query.pages[0]?.imageinfo?.[0];
  if (!ii) continue;
  const r = await fetch(ii.thumburl ?? ii.url, { headers: UA });
  const buf = Buffer.from(await r.arrayBuffer());
  if (!r.ok || buf.length < 200) continue;
  const dest = path.resolve(`public/logos/women/${iso.toLowerCase()}.png`);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(dest, buf);
  out[iso].logo = true;
  await sleep(150);
}

const dest = path.resolve("src/features/women/data/womenLeagues.json");
fs.mkdirSync(path.dirname(dest), { recursive: true });
fs.writeFileSync(dest, JSON.stringify(out) + "\n");
console.log({ countries: Object.keys(out).length, withTeams: Object.values(out).filter((x) => x.teams.length).length, logos: Object.values(out).filter((x) => x.logo).length });
