// Nombre, apellido, nacionalidades y peso de los jugadores de leaguePlayers.json
// desde Wikidata (entidad enlazada a su artículo de Wikipedia):
//   P735 nombre de pila, P734 apellido, P27 ciudadanía (+ P1532 país deportivo),
//   P2067 masa (kg), P26 cónyuge (sin fecha de fin), P1971 número de hijos / P40 hijos.
// Añade a cada jugador de src/features/player/data/leaguePlayers.json:
//   givenName?, familyName?, nats? (códigos ISO 3166-1 alfa-2), weight? (kg), married?, children?
// Requiere haber ejecutado antes 1-fetch.mjs.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = process.argv[2] ?? process.cwd();
const CACHE = path.join(path.dirname(fileURLToPath(import.meta.url)), ".cache");
fs.mkdirSync(CACHE, { recursive: true });
const OUT = path.join(ROOT, "src/features/player/data/leaguePlayers.json");
const data = JSON.parse(fs.readFileSync(OUT, "utf8"));
const UA = { "User-Agent": "FAS-web-client data import (contact: vizmar.vizcaino@gmail.com)" };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const wd = async (p) => {
  for (let i = 0; i < 5; i++) {
    const r = await fetch("https://www.wikidata.org/w/api.php?" + new URLSearchParams({ format: "json", action: "wbgetentities", ...p }), { headers: UA }).catch(() => null);
    if (r?.ok) return r.json();
    await sleep(2000 * (i + 1));
  }
  throw new Error("wikidata");
};
const chunks = (arr, n = 50) => Array.from({ length: Math.ceil(arr.length / n) }, (_, i) => arr.slice(i * n, i * n + n));
const ids = (e, prop) => (e.claims?.[prop] ?? [])
  .filter((c) => c.rank !== "deprecated")
  .sort((a, b) => (b.rank === "preferred") - (a.rank === "preferred"))
  .map((c) => c.mainsnak?.datavalue?.value?.id).filter(Boolean);

/* 1) entidades de los jugadores por título de Wikipedia */
const cacheFile = path.join(CACHE, "wikidata.json");
const cache = fs.existsSync(cacheFile) ? JSON.parse(fs.readFileSync(cacheFile, "utf8")) : { players: {}, items: {} };
for (const [k, v] of Object.entries(cache.players)) if (v && !("married" in v)) delete cache.players[k];
const titles = new Set();
for (const clubs of Object.values(data)) for (const players of Object.values(clubs)) for (const p of Object.values(players)) if (p.wiki) titles.add(p.wiki);
for (const batch of chunks([...titles].filter((t) => !(t in cache.players)))) {
  const j = await wd({ sites: "enwiki", titles: batch.join("|"), props: "claims|sitelinks", sitefilter: "enwiki" });
  for (const t of batch) cache.players[t] = null;
  for (const e of Object.values(j.entities ?? {})) {
    const t = e.sitelinks?.enwiki?.title;
    if (!t || e.missing !== undefined) continue;
    const mass = (e.claims?.P2067 ?? []).map((c) => c.mainsnak?.datavalue?.value)
      .find((v) => v && /Q11570$/.test(v.unit ?? ""));
    cache.players[t] = {
      given: ids(e, "P735"), family: ids(e, "P734"),
      nats: [...new Set([...ids(e, "P1532"), ...ids(e, "P27")])],
      weight: mass ? Math.round(Number(mass.amount)) : null,
      married: (e.claims?.P26 ?? []).some((c) => c.rank !== "deprecated" && !c.qualifiers?.P582),
      children: Number((e.claims?.P1971 ?? [])[0]?.mainsnak?.datavalue?.value?.amount ?? 0) || (e.claims?.P40 ?? []).length || null,
    };
  }
  fs.writeFileSync(cacheFile, JSON.stringify(cache));
  await sleep(300);
}

/* 2) etiquetas de nombres y código ISO alfa-2 (P297) de los países */
const need = new Set();
for (const v of Object.values(cache.players)) if (v) [...v.given, ...v.family, ...v.nats].forEach((q) => need.add(q));
for (const batch of chunks([...need].filter((q) => !(q in cache.items)))) {
  const j = await wd({ ids: batch.join("|"), props: "labels|claims", languages: "en" });
  for (const [q, e] of Object.entries(j.entities ?? {})) {
    cache.items[q] = { label: e.labels?.en?.value ?? null, iso2: e.claims?.P297?.[0]?.mainsnak?.datavalue?.value ?? null };
  }
  fs.writeFileSync(cacheFile, JSON.stringify(cache));
  await sleep(300);
}

/* 3) volcado en leaguePlayers.json */
const label = (q) => cache.items[q]?.label ?? null;
let n = { given: 0, family: 0, nats: 0, weight: 0, married: 0, children: 0 };
for (const clubs of Object.values(data)) for (const players of Object.values(clubs)) for (const p of Object.values(players)) {
  const v = cache.players[p.wiki];
  delete p.givenName; delete p.familyName; delete p.nats; delete p.weight; delete p.married; delete p.children;
  if (!v) continue;
  const given = v.given.map(label).filter(Boolean).join(" ");
  const family = v.family.map(label).filter(Boolean).join(" ");
  const nats = [...new Set(v.nats.map((q) => cache.items[q]?.iso2).filter(Boolean))];
  if (given) { p.givenName = given; n.given++; }
  if (family) { p.familyName = family; n.family++; }
  if (nats.length) { p.nats = nats; n.nats++; }
  // Pesos fuera de rango = dato erróneo en la fuente.
  if (v.married) { p.married = true; n.married++; }
  if (v.children) { p.children = v.children; n.children++; }
  if (v.weight >= 45 && v.weight <= 120) { p.weight = v.weight; n.weight++; }
}
fs.writeFileSync(OUT, JSON.stringify(data) + "\n");
console.log(`${titles.size} jugadores:`, n);
