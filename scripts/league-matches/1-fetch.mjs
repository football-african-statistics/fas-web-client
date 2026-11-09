// Partidos de las ligas nacionales cubiertas por la API pública de ESPN
// (site.api.espn.com, sin clave): resultados con goles y tarjetas, y próximos
// partidos con fecha, hora y estadio. Se usa la temporada vigente de cada liga en
// ESPN: su calendario (días con partido) y, día a día (la API no acepta rangos),
// los partidos de cada uno, guardados en .cache/<liga>/<AAAAMMDD>.json.
// Los días ya pasados se reutilizan de la caché; los futuros y los 7 últimos se
// vuelven a pedir (resultados y horarios cambian).
// Salida: .cache/events.json { ISO: { slug, events: [evento ESPN] } }
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const CACHE = path.join(path.dirname(fileURLToPath(import.meta.url)), ".cache");
// ISO → liga de ESPN (solo las 1.as divisiones africanas que ESPN publica).
export const ESPN_LEAGUES = { ZA: "rsa.1", NG: "nga.1", GH: "gha.1", KE: "ken.1", UG: "uga.1", ZM: "zam.1", ZW: "zim.1" };
const TODAY = new Date().toISOString().slice(0, 10);
const UA = "FAS-web-client data import";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const fresh = (day) => (new Date(TODAY) - new Date(day)) / 864e5 > 7;

const get = async (url) => {
  for (let i = 0; i < 4; i++) {
    const r = await fetch(url, { headers: { "User-Agent": UA } }).catch(() => null);
    if (r?.ok) return r.json();
    await sleep(1500 * (i + 1));
  }
  throw new Error(url);
};

const out = {};
for (const [iso, slug] of Object.entries(ESPN_LEAGUES)) {
  const dir = path.join(CACHE, slug);
  fs.mkdirSync(dir, { recursive: true });
  const base = `https://site.api.espn.com/apis/site/v2/sports/soccer/${slug}/scoreboard`;
  const league = (await get(base)).leagues[0];
  // Días con partido de la temporada vigente (el calendario viene en UTC 07:00 → día local).
  const days = [...new Set((league.calendar ?? []).map((d) => (typeof d === "string" ? d : d.startDate ?? d.value).slice(0, 10)))];
  const events = new Map();
  let requests = 0;
  for (const day of days) {
    const file = path.join(dir, day.replace(/-/g, "") + ".json");
    let json = fs.existsSync(file) && fresh(day) ? JSON.parse(fs.readFileSync(file, "utf8")) : null;
    if (!json) {
      json = await get(`${base}?dates=${day.replace(/-/g, "")}`);
      fs.writeFileSync(file, JSON.stringify(json));
      requests++;
      await sleep(150);
    }
    for (const e of json.events ?? []) events.set(e.id, e);
  }
  out[iso] = { slug, season: league.season?.displayName ?? null, events: [...events.values()].sort((a, b) => a.date.localeCompare(b.date)) };
  console.log(iso, slug, out[iso].season, days.length, "days,", out[iso].events.length, "events", `(${requests} requests)`);
}
fs.writeFileSync(path.join(CACHE, "events.json"), JSON.stringify(out));

// Resumen de cada partido terminado (estadísticas por equipo y alineaciones),
// solo en las ligas donde ESPN los publica (se comprueba con el primer partido).
const SUMMARY = path.join(CACHE, "summary");
fs.mkdirSync(SUMMARY, { recursive: true });
const summaryOf = async (slug, id) => {
  const file = path.join(SUMMARY, `${id}.json`);
  if (fs.existsSync(file)) return JSON.parse(fs.readFileSync(file, "utf8"));
  const j = await get(`https://site.api.espn.com/apis/site/v2/sports/soccer/${slug}/summary?event=${id}`);
  const v = {
    stats: (j.boxscore?.teams ?? []).map((t) => ({ team: t.team?.id, stats: Object.fromEntries((t.statistics ?? []).map((s) => [s.name, s.displayValue])) })),
    rosters: (j.rosters ?? []).map((r) => ({
      team: r.team?.id,
      formation: r.formation ?? null,
      players: (r.roster ?? []).map((p) => ({ name: p.athlete?.displayName, jersey: p.jersey ?? null, pos: p.position?.abbreviation ?? null, starter: Boolean(p.starter), subIn: Boolean(p.subbedIn), subOut: Boolean(p.subbedOut) })),
    })),
    attendance: j.gameInfo?.attendance || null,
  };
  fs.writeFileSync(file, JSON.stringify(v));
  await sleep(120);
  return v;
};
for (const [iso, { slug, events }] of Object.entries(out)) {
  const done = events.filter((e) => e.status.type.completed);
  if (!done.length) continue;
  const probe = await summaryOf(slug, done.at(-1).id);
  if (!probe.stats.some((s) => Object.keys(s.stats).length)) { console.log(iso, "sin estadísticas en ESPN"); continue; }
  for (const e of done) await summaryOf(slug, e.id);
  console.log(iso, done.length, "resúmenes");
}
