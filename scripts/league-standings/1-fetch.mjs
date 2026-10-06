// Paso 1: localiza los artículos de temporada de la 1.ª división de cada país
// en Wikipedia (enlaces del artículo de la liga + títulos "<temporada> <liga>")
// y descarga el HTML renderizado de las temporadas más recientes.
// Salida: .cache/seasons.json { ISO: { base, candidates: [título] } }  (base = artículo de la liga)
//         .cache/html/<título>.html
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL, fileURLToPath } from "node:url";

const ROOT = process.argv[2] ?? process.cwd();
const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), ".cache");
fs.mkdirSync(path.join(OUT, "html"), { recursive: true });
const { COUNTRY_LEAGUES } = await import(pathToFileURL(path.join(ROOT, "src/features/country/data/countryLeagues.js")).href);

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

const SEASON_RE = /^(\d{4})(?:[–-](\d{2}|\d{4}))?\s+(.+)$/;
const titleOf = (url) => decodeURIComponent(url.split("/wiki/")[1]).replace(/_/g, " ");
const fileOf = (title) => path.join(OUT, "html", title.replace(/[\\/:*?"<>|]/g, "_") + ".html");
// Temporadas que pueden estar en curso o recién terminadas (octubre de 2026).
const YEARS = [2026, 2025, 2024, 2023, 2022];
const seasonLabels = (y) => [`${y}–${String(y + 1).slice(2)}`, `${y}`];

const seasons = {};
for (const [iso, data] of Object.entries(COUNTRY_LEAGUES)) {
  let base = titleOf(data.source);
  const m = base.match(SEASON_RE);
  if (m) base = m[3];
  // Artículo de la liga (resolviendo redirecciones) y sus enlaces a temporadas.
  const j = await api({ action: "query", prop: "links", titles: base, pllimit: "max", plnamespace: "0", redirects: "1" });
  const page = j.query.pages[0];
  const canonical = page.missing ? base : page.title;
  const linked = (page.links ?? []).map((l) => l.title).filter((t) => {
    const s = t.match(SEASON_RE);
    return s && Number(s[1]) >= 2021 && (s[3] === canonical || s[3] === base);
  });
  const built = YEARS.flatMap((y) => seasonLabels(y).flatMap((l) => [`${l} ${canonical}`, `${l} ${base}`]));
  const check = [...new Set([...linked, ...built])];
  const exist = new Set();
  for (let i = 0; i < check.length; i += 50) {
    const r = await api({ action: "query", titles: check.slice(i, i + 50).join("|") });
    for (const p of r.query.pages) if (!p.missing) exist.add(p.title);
  }
  const candidates = [...exist]
    .map((t) => ({ t, y: Number(t.match(SEASON_RE)[1]) }))
    .filter((c) => c.y <= 2026)
    .sort((a, b) => b.y - a.y || b.t.length - a.t.length)
    .slice(0, 3)
    .map((c) => c.t);
  seasons[iso] = { base: canonical, candidates };
  // El artículo de la liga va al final: algunas solo tienen la tabla ahí.
  for (const t of [...candidates, canonical]) {
    if (fs.existsSync(fileOf(t))) continue;
    const p = await api({ action: "parse", page: t, prop: "text|revid", redirects: "1" }).catch(() => null);
    if (!p?.parse) continue;
    fs.writeFileSync(fileOf(t), `<!-- revid:${p.parse.revid} title:${p.parse.title} -->\n` + p.parse.text);
    await sleep(200);
  }
  console.log(iso, canonical, "→", candidates.join(" | ") || "—");
}
fs.writeFileSync(path.join(OUT, "seasons.json"), JSON.stringify(seasons, null, 1));
