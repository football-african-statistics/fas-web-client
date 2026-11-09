// Árbitros de los partidos de las competiciones de la CAF (AFCON, clasificación,
// CHAN, WAFCON, Champions League, Copa Confederación) y de la clasificación
// africana al Mundial, desde el resumen de cada partido en ESPN
// (site.api.espn.com/.../summary?event=<id>, gameInfo.officials). Cada nombre se
// cruza con la lista FIFA de árbitros (fifaReferees.json) para enlazarlo con su ficha.
// Escribe `referee` en cada partido de international.json y
// src/features/directories/data/cafAppointments.json:
//   { "<ISO>|<nombre en la lista FIFA>": [[código, temporada, id del partido]] }
// Va después de 1-fetch.mjs.
import fs from "node:fs";
import path from "node:path";

const DATA = path.resolve("src/features/competitions/data/international.json");
const FIFA = JSON.parse(fs.readFileSync(path.resolve("src/features/directories/data/fifaReferees.json"), "utf8"));
const OUT = path.resolve("src/features/directories/data/cafAppointments.json");
const CACHE = path.resolve(".cache/international-officials.json");

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const tokens = (s) => String(s).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().split(/[^a-z]+/).filter((w) => w.length > 1);

// Lista FIFA ("APELLIDOS Nombres"): árbitros principales (y VAR), con apellidos y nombres por separado.
const REFS = Object.entries(FIFA).flatMap(([iso, v]) => v.officials
  .filter(([, roles]) => roles.includes("referee") || roles.includes("vmo"))
  .map(([name]) => {
    const words = name.split(/\s+/);
    const surname = words.filter((w) => w === w.toUpperCase() && /[A-Z]/.test(w));
    return { iso, name, surname: tokens(surname.join(" ")), given: tokens(words.filter((w) => !surname.includes(w)).join(" ")) };
  }));

/** Misma palabra o casi (una letra de diferencia en palabras de 4 letras o más: Bekoussa / Bekouassa). */
const near = (a, b) => {
  if (a === b) return true;
  if (Math.min(a.length, b.length) < 4 || Math.abs(a.length - b.length) > 1) return false;
  const dp = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return dp[a.length][b.length] <= 1;
};

/**
 * Árbitro de la lista FIFA para un nombre de ESPN: al menos un apellido y dos
 * palabras en común (en cualquier orden, con una letra de tolerancia); el
 * único con más coincidencias, o null si hay empate.
 */
const matchRef = (full) => {
  const mine = tokens(full);
  const has = (w) => mine.some((x) => near(x, w));
  const scored = REFS.map((r) => ({ r, s: r.surname.filter(has).length, g: r.given.filter(has).length }))
    .filter((x) => x.s >= 1 && x.s + x.g >= 2)
    .sort((a, b) => b.s + b.g - (a.s + a.g));
  if (!scored.length || (scored[1] && scored[1].s + scored[1].g === scored[0].s + scored[0].g)) return null;
  return scored[0].r;
};

const cache = fs.existsSync(CACHE) ? JSON.parse(fs.readFileSync(CACHE, "utf8")) : {};
const data = JSON.parse(fs.readFileSync(DATA, "utf8"));
const appointments = {};
const unmatched = new Map();
let fetched = 0;
for (const [code, comp] of Object.entries(data)) {
  for (const m of comp.matches) {
    if (m.status !== "FT") continue;
    if (!(m.id in cache)) {
      let name = null;
      for (let i = 0; i < 3; i++) {
        const r = await fetch(`https://site.api.espn.com/apis/site/v2/sports/soccer/all/summary?event=${m.id}`).catch(() => null);
        if (r?.ok) { const j = await r.json(); name = j.gameInfo?.officials?.find((o) => o.order === 1)?.fullName ?? j.gameInfo?.officials?.[0]?.fullName ?? null; break; }
        await sleep(1000 * (i + 1));
      }
      cache[m.id] = name;
      fetched++;
      await sleep(90);
    }
    const name = cache[m.id];
    delete m.referee;
    if (!name) continue;
    const hit = matchRef(name);
    m.referee = hit ? { name: hit.name, iso: hit.iso } : { name };
    if (hit) (appointments[`${hit.iso}|${hit.name}`] ??= []).push([code, m.season, m.id]);
    else unmatched.set(name, (unmatched.get(name) ?? 0) + 1);
  }
}
fs.mkdirSync(path.dirname(CACHE), { recursive: true });
fs.writeFileSync(CACHE, JSON.stringify(cache));
fs.writeFileSync(DATA, JSON.stringify(data) + "\n");
fs.writeFileSync(OUT, JSON.stringify(appointments) + "\n");
const withRef = Object.values(cache).filter(Boolean).length;
console.log("resúmenes nuevos:", fetched, "· partidos con árbitro:", withRef, "· árbitros FIFA con designación CAF:", Object.keys(appointments).length);
console.log("sin cruzar con la lista FIFA:", unmatched.size, [...unmatched.entries()].sort((a, b) => b[1] - a[1]).slice(0, 25).map(([n, c]) => `${n} (${c})`).join(", "));
