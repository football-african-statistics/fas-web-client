// Logos de las competiciones que ESPN no tiene (o que trae con su escudo gris
// genérico): el del infobox de Wikipedia; si no hay, el de la competición
// madre (clasificación AFCON → AFCON). Además, el logo de la CAF
// (public/logos/competitions/caf.png), que la web usa cuando no hay ninguno.
// Marca `logo: true` en international.json. Va después de 1-fetch.mjs.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

const DIR = path.resolve("public/logos/competitions");
const DATA = path.resolve("src/features/competitions/data/international.json");
const API = "https://en.wikipedia.org/w/api.php?format=json&";
const UA = { headers: { "User-Agent": "fas-data-script" } };
// Escudo gris que ESPN devuelve cuando la liga no tiene logo
const ESPN_PLACEHOLDER = "4d564d81f65cca2ccb240f6f0fb635af";

const WIKI = {
  caf: "Confederation of African Football",
  chan: "African Nations Championship",
  wafcon: "Women's Africa Cup of Nations",
  "caf-conf": "CAF Confederation Cup",
};
const PARENT = { "afcon-q": "afcon" };

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const getJson = async (url) => {
  for (let i = 0; i < 5; i++) {
    const r = await fetch(url, UA).catch(() => null);
    const text = r?.ok ? await r.text() : "";
    try { return JSON.parse(text); } catch { await sleep(3000 * (i + 1)); }
  }
  return null;
};
const file = (code) => path.join(DIR, `${code}.png`);
const usable = (code) => fs.existsSync(file(code)) && crypto.createHash("md5").update(fs.readFileSync(file(code))).digest("hex") !== ESPN_PLACEHOLDER;

/** PNG (miniatura de 300 px) del logo del infobox del artículo. */
const wikiLogo = async (title) => {
  const j = await getJson(`${API}action=parse&prop=wikitext&redirects=1&page=${encodeURIComponent(title)}`);
  const m = (j?.parse?.wikitext?.["*"] ?? "").match(/\|\s*(?:logo|image)\s*=\s*\[?\[?(?:File:|Image:)?([^|\]\n]+\.(?:svg|png|jpg))/i);
  if (!m) return null;
  await sleep(1500);
  const f = await getJson(`${API}action=query&prop=imageinfo&iiprop=url&iiurlwidth=300&titles=File:${encodeURIComponent(m[1].trim())}`);
  const info = Object.values(f?.query?.pages ?? {})[0]?.imageinfo?.[0];
  return info?.thumburl ?? info?.url ?? null;
};

fs.mkdirSync(DIR, { recursive: true });
for (const [code, title] of Object.entries(WIKI)) {
  if (usable(code)) continue;
  const url = await wikiLogo(title);
  await sleep(1500);
  const r = url ? await fetch(url, UA).catch(() => null) : null;
  if (r?.ok) { fs.writeFileSync(file(code), Buffer.from(await r.arrayBuffer())); console.log(code, "←", url.split("?")[0]); }
  else console.log(code, "sin logo en Wikipedia");
}
for (const [code, parent] of Object.entries(PARENT)) {
  if (!usable(code) && usable(parent)) { fs.copyFileSync(file(parent), file(code)); console.log(code, "← logo de", parent); }
}

const data = JSON.parse(fs.readFileSync(DATA, "utf8"));
for (const [code, c] of Object.entries(data)) c.logo = usable(code);
fs.writeFileSync(DATA, JSON.stringify(data) + "\n");
console.log("logos:", Object.entries(data).map(([k, c]) => `${k}=${c.logo}`).join(" "), "· caf:", usable("caf"));
