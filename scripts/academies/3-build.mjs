// Genera src/features/academies/data/academies.json a partir de la extracción
// (academies.json del paso 2) + correcciones manuales justificadas por la fuente.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
const OUT = process.env.OUT_DIR ?? fileURLToPath(new URL(".cache", import.meta.url));
fs.mkdirSync(OUT, { recursive: true });
const raw = JSON.parse(fs.readFileSync(OUT + "/academies.json", "utf8"));
const { COUNTRY_LEAGUES, clubSlug } = await import(pathToFileURL(path.resolve("src/features/country/data/countryLeagues.js")).href);

const EXCLUDE = new Set(["Raja-Oasis Sports Complex"]); // complejo deportivo, no academia
// JMG Academy: un solo artículo para una red con sedes africanas (categorías
// "JMG Academy (Bamako/Abidjan/Accra/Djékanou)") → una ficha por sede.
const SEATS = {
  "JMG Academy": [
    { iso: "ML", city: "Bamako", name: "JMG Academy (Bamako)" },
    { iso: "CI", city: "Abidjan", name: "JMG Academy (Abidjan)" },
    { iso: "GH", city: "Accra", name: "JMG Academy (Accra)" },
  ],
};

const slug = (s) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
const norm = (s) => String(s ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase()
  .replace(/\b(fc|f c|sc|ac|club|football|soccer|academy|academie|de|du|the)\b/g, " ").replace(/[^a-z0-9]+/g, " ").trim();

/** Club de la liga nacional con el mismo nombre (la academia compite con ese equipo). */
const clubOf = (iso, name) => {
  for (const league of COUNTRY_LEAGUES[iso]?.leagues ?? []) {
    const hit = league.teams.find(([club]) => norm(club) && norm(club) === norm(name));
    if (hit) return { league: league.id, leagueName: league.name, club: clubSlug(hit[0]), clubName: hit[0] };
  }
  return null;
};

const expanded = raw.filter((a) => !EXCLUDE.has(a.title))
  .flatMap((a) => (SEATS[a.title] ?? [null]).map((seat) => (seat ? { ...a, ...seat } : a)));
for (const a of expanded) if (!a.founded) a.founded = a.lead.match(/(?:founded|established|created) in (\d{4})/i)?.[1] ?? null;

const out = expanded.map((a) => {
  const name = a.name ?? a.title;
  // Restos de marcado ("|", "=") → el valor no es fiable.
  const ok = (v) => (v && !/[|=]/.test(v) ? v.trim() : null);
  const site = ok(a.website?.replace(/\|+\s*$/, ""))?.replace(/^https?:\/\//, "").replace(/\/$/, "") ?? null;
  const website = site && /^[\w.-]+\.[a-z]{2,}(\/\S*)?$/i.test(site) ? site : null;
  const city = ok(a.city?.replace(/\|+\s*$/, ""))?.split(/,|·/)[0].trim() || null;
  const founder = ok(a.founder?.replace(/\|+\s*$/, ""));
  return {
    id: slug(name), name, iso: a.iso, city,
    founded: a.founded, founder, website, gender: a.gender,
    leagues: a.leagues ?? [], ageGroups: a.ageGroups ?? [], squad: a.squad ?? [],
    club: clubOf(a.iso, name),
    description: a.lead, wiki: a.wiki, revised: a.revised,
  };
}).sort((a, b) => a.name.localeCompare(b.name));
const ids = new Set(); for (const a of out) { if (ids.has(a.id)) throw new Error("dup id " + a.id); ids.add(a.id); }
fs.writeFileSync("src/features/academies/data/academies.json", JSON.stringify(out, null, 1) + "\n");
const byIso = {}; for (const a of out) byIso[a.iso] = (byIso[a.iso] ?? 0) + 1;
console.log("academies:", out.length, "countries:", Object.keys(byIso).length,
  "with leagues:", out.filter((a) => a.leagues.length).length,
  "with age groups:", out.filter((a) => a.ageGroups.length).length,
  "with squad:", out.filter((a) => a.squad.length).length,
  "linked to a league club:", out.filter((a) => a.club).length);
console.log(out.map((a) => `${a.iso} ${a.name} | leagues: ${a.leagues.join(" / ") || "-"} | U: ${a.ageGroups.join(",") || "-"} | squad: ${a.squad.length} | club: ${a.club?.clubName ?? "-"}`).join("\n"));
