import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
const { AFRICA_COUNTRY_LIST } = await import(pathToFileURL(path.resolve("src/features/map/data/africaCountries.js")).href);
const OUT = process.env.OUT_DIR ?? fileURLToPath(new URL(".cache", import.meta.url));
fs.mkdirSync(OUT, { recursive: true });
const UA = { "User-Agent": "FAS-web-client data import (contact: vizmar.vizcaino@gmail.com)" };
const api = async (p) => (await fetch("https://en.wikipedia.org/w/api.php?" + new URLSearchParams({ format: "json", formatversion: "2", ...p }), { headers: UA })).json();
const names = AFRICA_COUNTRY_LIST.map((c) => c.name);
const extra = ["Ivory Coast", "DR Congo", "Democratic Republic of the Congo", "Republic of the Congo", "Cape Verde", "The Gambia", "Eswatini", "Swaziland", "São Tomé"];
const isAfrican = (t) => /Africa/.test(t) || [...names, ...extra].some((n) => t.includes(n));
const seen = new Set(); const pages = new Map();
const walk = async (cat, depth) => {
  if (seen.has(cat) || depth > 3) return; seen.add(cat);
  let cont;
  do {
    const j = await api({ action: "query", list: "categorymembers", cmtitle: cat, cmlimit: "500", ...(cont ? { cmcontinue: cont } : {}) });
    for (const m of j.query?.categorymembers ?? []) {
      if (m.ns === 14) { if (depth === 0 ? isAfrican(m.title) || /by country/.test(m.title) : isAfrican(m.title) || depth >= 1) await walk(m.title, depth + 1); }
      else if (m.ns === 0) pages.set(m.title, cat);
    }
    cont = j.continue?.cmcontinue;
  } while (cont);
};
await walk("Category:Football academies in Africa", 1);
// "by country": solo subcategorías africanas
const j = await api({ action: "query", list: "categorymembers", cmtitle: "Category:Association football academies by country", cmlimit: "500" });
for (const m of j.query?.categorymembers ?? []) if (m.ns === 14 && isAfrican(m.title)) await walk(m.title, 1);
fs.writeFileSync(OUT + "/candidates.json", JSON.stringify([...pages].map(([title, cat]) => ({ title, cat })), null, 1));
console.log("categories:", [...seen].filter((c) => c !== "x").join(" | "));
console.log("articles:", pages.size);
console.log([...pages.keys()].join(" | "));
