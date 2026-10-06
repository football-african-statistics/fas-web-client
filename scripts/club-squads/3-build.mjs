// Paso 3: limpia squads.json y genera src/features/country/data/squads/<iso>.json
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = process.argv[2] ?? process.cwd();
const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), ".cache");
fs.mkdirSync(OUT, { recursive: true });
const squads = JSON.parse(fs.readFileSync(path.join(OUT, "squads.json"), "utf8"));
const dest = path.join(ROOT, "src/features/country/data/squads");
fs.mkdirSync(dest, { recursive: true });

const POS_MAP = { GK: "GK", DF: "DF", MF: "MF", FW: "FW", LB: "DF", RB: "DF", CB: "DF", DM: "MF", CM: "MF", AM: "MF", MID: "MF", RW: "FW", LW: "FW", ST: "FW", CF: "FW" };

/** Entrenador: limpia restos de marcado; null si no es un nombre o es un dato antiguo. */
const cleanCoach = (raw) => {
  if (!raw) return { coach: null };
  let v = String(raw).split("{{")[0];
  v = v.replace(/[[\]]/g, "").replace(/\|+\s*$/g, "").replace(/^\s*\|+/, "").trim();
  // restos de una imagen de bandera: "20px|Gabonese Alain Mandrault"
  v = v.replace(/^.*?\d+px\|/i, "").replace(/^[A-Z][a-z]+(?:ese|ian|ish|an|i)\s+(?=[A-Z]\S* [A-Z])/, "").trim();
  if (/\(\s*in\s+\d{4}\s*\)/i.test(v)) return { coach: null }; // dato fechado en el pasado
  let interim = false;
  if (/\b(acting|interim|caretaker)\b/i.test(v)) interim = true;
  v = v.replace(/\((?:head\s*)?coach\)|\(current\)|\(acting\)|\(interim\)|\(caretaker\)/gi, "")
    .replace(/\b(acting|interim|caretaker)\b(\s+head\s+coach)?/gi, "")
    .replace(/\s+/g, " ").trim();
  if (!v || v.length < 3 || /^[?\-–—|]+$/.test(v) || /^(vacant|tbd|tba|none|unknown|n\/a)$/i.test(v)) return { coach: null };
  return interim ? { coach: v, coachRole: "interim" } : { coach: v };
};

/* Nacionalidad: la fuente mezcla códigos FIFA ("EGY") y nombres ("Egypt"); los
   nombres de países africanos se pasan a su código FIFA. */
const { AFRICA_COUNTRIES } = await import(pathToFileURL(path.join(ROOT, "src/features/map/data/africaCountries.js")).href);
const { FIFA_CODES } = await import(pathToFileURL(path.join(ROOT, "src/features/country/data/fifaCodes.js")).href);
const NAME_TO_FIFA = Object.fromEntries(Object.values(AFRICA_COUNTRIES).map((c) => [c.name.toLowerCase(), FIFA_CODES[c.iso]]));
Object.assign(NAME_TO_FIFA, {
  "ivory coast": "CIV", "cote d'ivoire": "CIV", "côte d'ivoire": "CIV", "dr congo": "COD", "democratic republic of the congo": "COD",
  "congo dr": "COD", "republic of the congo": "CGO", "congo": "CGO", "cape verde": "CPV", "cabo verde": "CPV", "the gambia": "GAM",
  "gambia": "GAM", "swaziland": "SWZ", "eswatini": "SWZ", "sao tome and principe": "STP", "são tomé and príncipe": "STP",
  "central african republic": "CTA", "equatorial guinea": "EQG", "guinea-bissau": "GNB", "south sudan": "SSD",
});
const normNat = (nat) => (nat ? NAME_TO_FIFA[String(nat).trim().toLowerCase()] ?? nat : null);

/** Jugador: [dorsal, posición, nacionalidad, nombre, rol?, nota?] */
const cleanPlayer = (p) => {
  let name = p.name;
  let note = null;
  const loan = name.match(/\s*\(on loan from ([^)]+)\)\s*$/i);
  if (loan) { note = `loan:${loan[1].replace(/ F\.C\.$/, "").trim()}`; name = name.replace(loan[0], "").trim(); }
  const pos = p.pos ? (POS_MAP[String(p.pos).toUpperCase()] ?? null) : null;
  const row = [p.no ?? null, pos, normNat(p.nat), name];
  if (p.role || note) row.push(p.role ?? null);
  if (note) row.push(note);
  return row;
};

const byIso = {};
const stats = { clubs: 0, coaches: 0, squads: 0, players: 0, droppedCoach: 0, women: 0 };
for (const [key, v] of Object.entries(squads)) {
  if (!v) continue;
  if (/\(women\)/i.test(decodeURIComponent(v.wiki))) { stats.women++; continue; }
  const [iso, club] = key.split("|");
  const { coach, coachRole } = cleanCoach(v.coach);
  if (v.coach && !coach) stats.droppedCoach++;
  const squad = v.squad.map(cleanPlayer);
  if (!coach && squad.length === 0) continue; // sin datos útiles
  byIso[iso] ??= {};
  byIso[iso][club] = { wiki: v.wiki, revised: v.revised, coach, ...(coachRole ? { coachRole } : {}), squad };
  stats.clubs++;
  if (coach) stats.coaches++;
  if (squad.length) { stats.squads++; stats.players += squad.length; }
}
for (const f of fs.readdirSync(dest)) if (f.endsWith(".json")) fs.unlinkSync(path.join(dest, f));
for (const [iso, clubs] of Object.entries(byIso)) {
  fs.writeFileSync(path.join(dest, `${iso.toLowerCase()}.json`), JSON.stringify(clubs));
}
// Resumen por país (clubes con datos, entrenadores, jugadores) para listados sin cargar cada JSON.
const summary = Object.fromEntries(Object.entries(byIso).map(([iso, clubs]) => {
  const list = Object.values(clubs);
  return [iso, { clubs: list.length, coaches: list.filter((c) => c.coach).length, players: list.reduce((n, c) => n + c.squad.length, 0) }];
}));
fs.writeFileSync(path.join(ROOT, "src/features/country/data/squadsSummary.json"), JSON.stringify(summary, null, 1) + "\n");
console.log(stats, "countries with data:", Object.keys(byIso).length);
