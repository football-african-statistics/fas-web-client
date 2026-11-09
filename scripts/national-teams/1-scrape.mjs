// Selecciones nacionales (masculina y femenina) de los 54 países africanos desde
// Wikipedia: ficha renderizada (incluye ranking FIFA, que es una plantilla) y
// convocatoria actual ({{nat fs g player}} de la sección "Current squad").
// Salida: .cache/national-teams.json
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
const OUT = process.env.OUT_DIR ?? fileURLToPath(new URL(".cache", import.meta.url));
fs.mkdirSync(OUT, { recursive: true });
const { AFRICA_COUNTRY_LIST } = await import(pathToFileURL(path.resolve("src/features/map/data/africaCountries.js")).href);
const { cleanWiki, squadOf } = await import(new URL("./parse.mjs", import.meta.url).href);
const { FIFA_CODES } = await import(pathToFileURL(path.resolve("src/features/country/data/fifaCodes.js")).href);

const UA = { "User-Agent": "FAS-web-client data import (contact: vizmar.vizcaino@gmail.com)" };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const api = async (p) => {
  for (let i = 0; i < 4; i++) {
    const res = await fetch("https://en.wikipedia.org/w/api.php?" + new URLSearchParams({ format: "json", formatversion: "2", ...p }), { headers: UA });
    if (res.ok) return res.json();
    await sleep(1500 * (i + 1));
  }
  throw new Error("api " + JSON.stringify(p));
};

// Nombre del país tal como lo usan los títulos de Wikipedia.
const WIKI_NAME = {
  CI: "Ivory Coast", CD: "DR Congo", CG: "Congo", CV: "Cape Verde", GM: "Gambia", ST: "São Tomé and Príncipe", SZ: "Eswatini",
};

const txt = (x) => String(x ?? "").replace(/<style[\s\S]*?<\/style>/g, "").replace(/<sup[\s\S]*?<\/sup>/g, "")
  .replace(/<br\s*\/?>/g, " · ").replace(/<[^>]+>/g, "").replace(/&#160;|&nbsp;/g, " ").replace(/&amp;/g, "&")
  .replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&#91;.*?&#93;/g, "").replace(/\s+/g, " ").trim();

/** Filas de la ficha: { "Nickname": "...", "FIFA ranking › Current": "...", "Biggest win": "..." }. */
const infoboxRows = (html) => {
  const start = html.indexOf('class="infobox');
  if (start < 0) return {};
  const end = html.indexOf("<p>", start);
  const box = html.slice(start, end > 0 ? end : undefined);
  const rows = {};
  let header = "";
  for (const tr of box.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/g)) {
    const cells = tr[1];
    const th = cells.match(/<th[^>]*>([\s\S]*?)<\/th>/);
    const td = cells.match(/<td[^>]*>([\s\S]*?)<\/td>/);
    if (th && !td && /colspan/.test(cells)) { header = txt(th[1]); continue; }
    if (th && td) rows[`${header ? header + " › " : ""}${txt(th[1])}`] = txt(td[1]);
    else if (td && !th && header && /colspan/.test(cells) && !rows[header]) rows[header] = txt(td[1]);
  }
  return rows;
};

/* ---------- recorrido ---------- */
const result = {};
const log = [];
for (const c of AFRICA_COUNTRY_LIST) {
  const base = WIKI_NAME[c.iso] ?? c.name;
  result[c.iso] = {};
  for (const [gender, title] of [["men", `${base} national football team`], ["women", `${base} women's national football team`]]) {
    try {
      const j = await api({ action: "parse", page: title, prop: "text|sections|revid", section: "0", redirects: "1" });
      if (j.error) { log.push(`${c.iso} ${gender}: missing (${title})`); result[c.iso][gender] = null; continue; }
      const realTitle = j.parse.title;
      const rows = infoboxRows(j.parse.text);
      // Validaciones: código FIFA del país y, para la femenina, que el artículo lo sea.
      const code = rows["FIFA code"] ?? rows["FIFA Code"] ?? null;
      const okCode = !code || code.toUpperCase().includes(FIFA_CODES[c.iso]);
      const okGender = gender === "women" ? /women/i.test(realTitle) : !/women/i.test(realTitle);
      if (!okCode || !okGender) { log.push(`${c.iso} ${gender}: rejected ${realTitle} (code ${code})`); result[c.iso][gender] = null; continue; }
      const sections = (await api({ action: "parse", page: realTitle, prop: "sections" })).parse.sections;
      const sq = sections.find((s) => /^current squad$/i.test(s.line.trim())) ?? sections.find((s) => /squad/i.test(s.line) && !/previous|former|recent|all-time|record/i.test(s.line));
      let squad = []; let squadNote = null;
      if (sq) {
        const wt = (await api({ action: "parse", page: realTitle, prop: "wikitext", section: sq.index })).parse.wikitext;
        squad = squadOf(wt);
        squadNote = cleanWiki(wt.replace(/^==.*==\s*$/m, "").split(/\{\{/)[0]).split(/(?<=\.)\s/)[0]?.slice(0, 300) || null;
      }
      const rev = await api({ action: "query", prop: "revisions", rvprop: "timestamp", titles: realTitle });
      result[c.iso][gender] = {
        title: realTitle,
        wiki: `https://en.wikipedia.org/wiki/${encodeURIComponent(realTitle.replace(/ /g, "_"))}`,
        revised: rev.query.pages[0]?.revisions?.[0]?.timestamp?.slice(0, 10) ?? null,
        info: rows,
        squad,
        squadNote,
      };
      log.push(`${c.iso} ${gender}: ${realTitle} · ${Object.keys(rows).length} fields · ${squad.length} players`);
    } catch (e) {
      log.push(`${c.iso} ${gender}: ERROR ${e.message.slice(0, 120)}`);
      result[c.iso][gender] = null;
    }
    console.log(log.at(-1));
    await sleep(200);
  }
  fs.writeFileSync(path.join(OUT, "national-teams.json"), JSON.stringify(result, null, 1));
}
console.log("DONE");
