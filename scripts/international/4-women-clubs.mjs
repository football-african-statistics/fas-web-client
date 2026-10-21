// CAF Women's Champions League (fase final) desde Wikipedia: ESPN no la tiene.
// Lee el artículo de cada edición ("2025 CAF Women's Champions League"): los
// partidos ({{Football box}}: fecha, equipos con su país, marcador, penaltis,
// estadio y árbitro), la ronda por la sección en la que están (grupos,
// semifinales, tercer puesto, final) y las tablas de grupo ({{#invoke:Sports
// table}}). Cada club se enlaza con el de nuestra liga femenina de su país.
// Añade la competición `caf-wcl` a src/features/competitions/data/international.json
// (ejecutar después de 1-fetch.mjs, que reescribe el fichero).
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const { leaguesFor } = await import(pathToFileURL(path.resolve("src/features/country/data/countryLeagues.js")).href);
const { FIFA_CODES } = await import(pathToFileURL(path.resolve("src/features/country/data/fifaCodes.js")).href);

const OUT = path.resolve("src/features/competitions/data/international.json");
const UA = { "User-Agent": "FAS-web-client data import (contact: vizmar.vizcaino@gmail.com)" };
const FIRST = 2021; // primera edición
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// Códigos FIFA → ISO, más los que Wikipedia usa a veces en {{flagicon}} ("DRC" = COD)
const ISO_OF_FIFA = { ...Object.fromEntries(Object.entries(FIFA_CODES).map(([iso, f]) => [f, iso])), DRC: "CD" };
const title = (y) => `${y} CAF Women's Champions League`;

const wikitext = async (t) => {
  const u = `https://en.wikipedia.org/w/api.php?action=query&prop=revisions&rvprop=content&rvslots=main&format=json&formatversion=2&redirects=1&titles=${encodeURIComponent(t)}`;
  const p = (await (await fetch(u, { headers: UA })).json()).query.pages[0];
  return p.missing ? null : p.revisions[0].slots.main.content;
};

/** "[[AS FAR (women)|AS FAR]] {{fbaicon|MAR}}" → { name: "AS FAR", fifa: "MAR" } */
const team = (s) => {
  const fifa = s.match(/\{\{\s*(?:fbaicon|flagicon|fbicon|flagdeco)\s*\|\s*([A-Z]{3})/i)?.[1]?.toUpperCase() ?? null;
  const link = s.match(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/);
  const name = (link ? (link[2] ?? link[1]) : s.replace(/\{\{[^}]*\}\}/g, "")).replace(/\s*\((women|football club)\)\s*/i, "").trim();
  return { name, fifa };
};
const field = (box, k) => box.match(new RegExp(`\\|\\s*${k}\\s*=\\s*([^\\n]*)`, "i"))?.[1]?.trim() ?? "";
const score = (s) => s.match(/(\d+)\s*[–-]\s*(\d+)/)?.slice(1).map(Number) ?? null;
/** Sin campo `score` (final de 2021): los goles que lista la caja, si lista alguno. */
const goalsCount = (box) => {
  const n = (k) => (box.split(new RegExp(`\\|\\s*${k}\\s*=`, "i"))[1]?.split(/\n\s*\|/)[0] ?? "").match(/\{\{\s*goal\s*\|/gi)?.length ?? 0;
  const [a, b] = [n("goals1"), n("goals2")];
  return a + b > 0 ? [a, b] : null;
};

/** Nombre comparable: sin acentos, sin "Women/Ladies/Féminin…" ni sufijos de club. */
const key = (n) => String(n).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase()
  .replace(/\b(women|womens|ladies|feminin|feminine|femenino|femmes|dames|fc|sc|ac|cf)\b/g, " ").replace(/[^a-z0-9]+/g, " ").trim();
/** Club de nuestra liga femenina del país, o null. */
const ourClub = (iso, name) => {
  const w = (leaguesFor(iso)?.leagues ?? []).find((l) => l.gender === "women");
  const k = key(name);
  const hit = w?.teams.find(([n]) => { const x = key(n); return x === k || ` ${x} `.includes(` ${k} `) || ` ${k} `.includes(` ${x} `); });
  return hit?.[0] ?? null;
};

const ROUND = [
  [/^group\s+[a-z]/i, "group-stage"], [/semi/i, "semifinals"], [/third|3rd/i, "3rd-place-match"], [/^final/i, "final"],
];

const parseEdition = (w, year) => {
  const matches = [];
  const groups = [];
  let round = null;
  // recorrer secciones y cajas en orden
  const tokens = w.split(/(\n=+[^=\n]+=+\s*\n|\{\{\s*Football box)/i);
  for (let i = 0; i < tokens.length; i++) {
    const tk = tokens[i];
    const h = tk.match(/^\n(=+)\s*([^=\n]+?)\s*=+\s*\n$/);
    if (h) { round = ROUND.find(([re]) => re.test(h[2]))?.[1] ?? (/(group|knockout)/i.test(h[2]) ? round : null); continue; }
    if (!/^\{\{\s*Football box/i.test(tk) || !round) continue;
    const box = tokens[i + 1] ?? "";
    const d = box.match(/Start date\s*\|\s*(\d{4})\s*\|\s*(\d{1,2})\s*\|\s*(\d{1,2})/i);
    const t1 = team(field(box, "team1")), t2 = team(field(box, "team2"));
    if (!d || !t1.name || !t2.name) continue;
    const sc = score(field(box, "score")) ?? (field(box, "score") ? null : goalsCount(box));
    const pens = score(field(box, "penaltyscore"));
    const time = field(box, "time").match(/(\d{1,2}):(\d{2})/);
    const date = `${d[1]}-${d[2].padStart(2, "0")}-${d[3].padStart(2, "0")}T${time ? `${time[1].padStart(2, "0")}:${time[2]}` : "12:00"}Z`;
    const side = (tm, goals, p) => {
      const iso = ISO_OF_FIFA[tm.fifa] ?? null;
      const club = iso ? ourClub(iso, tm.name) : null;
      return { id: `wiki:${key(tm.name).replace(/ /g, "-")}`, name: tm.name, score: goals, ...(p != null ? { pens: p } : {}), country: iso, clubIso: iso, club };
    };
    matches.push({
      // Sin marcador en la fuente: "NS" si aún no se ha jugado; "NR" (sin resultado) si ya pasó la fecha
      id: `wcl-${year}-${matches.length + 1}`, date, season: year, round, status: sc ? "FT" : new Date(date) < new Date() ? "NR" : "NS",
      venue: field(box, "stadium").replace(/\[\[(?:[^\]|]+\|)?([^\]]+)\]\]/g, "$1").split(",")[0].trim() || null,
      home: side(t1, sc?.[0] ?? null, pens?.[0]), away: side(t2, sc?.[1] ?? null, pens?.[1]),
    });
  }
  // tablas de grupo
  for (const tbl of w.split(/\{\{\s*#invoke:\s*Sports table/i).slice(1)) {
    const body = tbl.slice(0, tbl.indexOf("}}</onlyinclude>") > 0 ? tbl.indexOf("}}</onlyinclude>") : 4000);
    const section = body.match(/\|\s*section\s*=\s*([^\n|]+)/)?.[1]?.trim() ?? "Group";
    const order = (body.match(/\|\s*team_order\s*=\s*([^\n|]+)/)?.[1] ?? "").split(",").map((x) => x.trim()).filter(Boolean);
    const num = (k, c) => Number(body.match(new RegExp(`\\|\\s*${k}_${c}\\s*=\\s*(\\d+)`))?.[1] ?? 0);
    const rows = order.map((c, i) => {
      const tm = team(body.match(new RegExp(`\\|\\s*name_${c}\\s*=\\s*([^\\n]+)`))?.[1] ?? "");
      const [w, d, l, gf, ga] = ["win", "draw", "loss", "gf", "ga"].map((k) => num(k, c));
      const iso = ISO_OF_FIFA[tm.fifa] ?? null;
      return { id: `wiki:${key(tm.name).replace(/ /g, "-")}`, name: tm.name, country: iso, clubIso: iso, club: iso ? ourClub(iso, tm.name) : null, rank: i + 1, pld: w + d + l, w, d, l, gf, ga, gd: gf - ga, pts: w * 3 + d };
    }).filter((r) => r.name);
    if (rows.length) groups.push({ name: `${year} CAF Women's Champions League - ${section}`, rows });
  }
  return { matches, groups };
};

const all = { matches: [], groups: [] };
let last = null;
for (let y = FIRST; y <= new Date().getFullYear() + 1; y++) {
  let w = await wikitext(title(y));
  await sleep(400);
  if (!w) continue;
  w = w.replace(/<!--[\s\S]*?-->/g, ""); // lo comentado no cuenta (2025 tiene un {{#lst}} comentado)
  // Secciones copiadas de otro artículo ({{#lst:2024 CAF Women's Champions League final}}): se traen
  for (const [tpl, src] of [...w.matchAll(/\{\{\s*#lst:\s*([^}|]+?)\s*\}\}/gi)].map((m) => [m[0], m[1]])) {
    const sub = await wikitext(src);
    await sleep(400);
    if (sub) w = w.replace(tpl, sub.replace(/\n=+[^=\n]+=+\s*\n/g, "\n"));
  }
  const e = parseEdition(w, y);
  console.log(`${y}: ${e.matches.length} partidos, ${e.groups.length} grupos`);
  all.matches.push(...e.matches);
  all.groups.push(...e.groups);
  if (e.matches.length || e.groups.length) last = y;
}

const data = JSON.parse(fs.readFileSync(OUT, "utf8"));
data["caf-wcl"] = {
  code: "caf-wcl", slug: null, kind: "club", gender: "women", seasonLabel: "year",
  name: "CAF Women's Champions League", edition: last ? title(last) : null, seasonYear: last,
  start: all.matches[0]?.date ?? null, end: all.matches.at(-1)?.date ?? null, logo: false,
  groups: all.groups, matches: all.matches,
  source: { name: "Wikipedia", url: `https://en.wikipedia.org/wiki/${encodeURIComponent(title(last ?? FIRST).replace(/ /g, "_"))}` },
  fetched: new Date().toISOString().slice(0, 10),
};
fs.writeFileSync(OUT, JSON.stringify(data) + "\n");
const linked = new Set(all.matches.flatMap((m) => [m.home, m.away]).filter((t) => t.club).map((t) => t.club));
console.log(`\ncaf-wcl: ${all.matches.length} partidos, ${all.groups.length} grupos; clubes enlazados con nuestras ligas: ${linked.size}`);
