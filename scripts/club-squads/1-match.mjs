// Paso 1: enlaza cada club de countryLeagues.js con su artículo de Wikipedia a
// partir de los enlaces del artículo fuente de su liga. Salida: matches.json
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL, fileURLToPath } from "node:url";

const ROOT = process.argv[2] ?? process.cwd();
const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), ".cache");
fs.mkdirSync(OUT, { recursive: true });
const { COUNTRY_LEAGUES } = await import(pathToFileURL(path.join(ROOT, "src/features/country/data/countryLeagues.js")).href);

const UA = "FAS-web-client data import (contact: vizmar.vizcaino@gmail.com)";
const api = async (params) => {
  const url = "https://en.wikipedia.org/w/api.php?" + new URLSearchParams({ format: "json", formatversion: "2", ...params });
  for (let i = 0; i < 4; i++) {
    const res = await fetch(url, { headers: { "User-Agent": UA } });
    if (res.ok) return res.json();
    await new Promise((r) => setTimeout(r, 1500 * (i + 1)));
  }
  throw new Error("API failed " + url);
};

export const norm = (s) => String(s ?? "")
  .normalize("NFD").replace(/[̀-ͯ]/g, "")
  .toLowerCase()
  .replace(/\(.*?\)/g, " ")
  .replace(/[^a-z0-9]+/g, " ")
  .replace(/\b(fc|f c|sc|s c|ac|cf|club|football|soccer|sporting|de|du|la|le|les|al|el|the)\b/g, " ")
  .replace(/\s+/g, " ").trim();

const titleFromUrl = (u) => decodeURIComponent(u.split("/wiki/")[1]).replace(/_/g, " ");

const matches = {};
let total = 0, matched = 0;
for (const [iso, data] of Object.entries(COUNTRY_LEAGUES)) {
  const page = titleFromUrl(data.source);
  const j = await api({ action: "parse", page, prop: "wikitext", redirects: "1" });
  const wt = j.parse?.wikitext ?? "";
  // pares [[Título|Etiqueta]] y [[Título]]
  const links = [];
  for (const m of wt.matchAll(/\[\[([^\]|#]+)(?:\|([^\]]+))?\]\]/g)) {
    const title = m[1].trim();
    if (/^(File|Image|Category|wikt|Template):/i.test(title)) continue;
    links.push({ title, label: (m[2] ?? m[1]).trim() });
  }
  for (const league of data.leagues) {
    for (const [name] of league.teams) {
      total++;
      const n = norm(name);
      // 1) el enlace de la tabla lleva el nombre del club (lo decidió un editor de Wikipedia)
      let hit = links.find((l) => norm(l.label) === n);
      let via = "label";
      // 2) título idéntico
      if (!hit) { hit = links.find((l) => norm(l.title) === n); via = "title"; }
      // 3) todas las palabras del nombre están en el título (sin fragmentos de palabra)
      if (!hit && n) {
        const words = n.split(" ");
        hit = links.find((l) => { const t = new Set(norm(l.title).split(" ")); return words.every((w) => t.has(w)); });
        via = "tokens";
      }
      if (hit) { matched++; matches[`${iso}|${name}`] = { title: hit.title, via }; }
      else matches[`${iso}|${name}`] = null;
    }
  }
  process.stdout.write(`${iso} `);
  await new Promise((r) => setTimeout(r, 300));
}
fs.writeFileSync(path.join(OUT, "matches.json"), JSON.stringify(matches, null, 1));
console.log(`\nmatched ${matched}/${total}`);
