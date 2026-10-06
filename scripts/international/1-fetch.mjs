// Competiciones internacionales africanas desde ESPN (site.api.espn.com, sin clave):
// selecciones (AFCON, clasificación AFCON, clasificación del Mundial, CHAN,
// AFCON femenina) y clubes (CAF Champions League, CAF Confederation Cup).
// Por competición: edición (temporada), logo, grupos con su clasificación y
// todos los partidos (fase, fecha, marcador, penaltis, estadio). Cada equipo
// se enlaza con lo que ya hay en FAS: selección → ISO del país; club → club de
// una liga africana de los datos (findClubAnywhere).
// Salida: src/features/competitions/data/international.json y
// public/logos/competitions/<code>.png
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const { AFRICA_COUNTRY_LIST } = await import(pathToFileURL(path.resolve("src/features/map/data/africaCountries.js")).href);
const { findClubAnywhere, COUNTRY_LEAGUES } = await import(pathToFileURL(path.resolve("src/features/country/data/countryLeagues.js")).href);

export const COMPETITIONS = [
  { code: "afcon", slug: "caf.nations", kind: "national", gender: "men" },
  { code: "afcon-q", slug: "caf.nations_qual", kind: "national", gender: "men" },
  { code: "wc-qualifiers", slug: "fifa.worldq.caf", kind: "national", gender: "men" },
  { code: "chan", slug: "caf.championship", kind: "national", gender: "men" },
  { code: "wafcon", slug: "caf.w.nations", kind: "national", gender: "women" },
  { code: "caf-cl", slug: "caf.champions", kind: "club", gender: "men" },
  { code: "caf-conf", slug: "caf.confed", kind: "club", gender: "men" },
];

const NOW = new Date("2026-10-05T12:00:00Z");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const get = async (url) => {
  for (let i = 0; i < 4; i++) {
    const r = await fetch(url).catch(() => null);
    if (r?.ok) return r.json();
    await sleep(800 * (i + 1));
  }
  return null;
};
const norm = (s) => String(s ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z]/g, "");
const ALIAS = { ivorycoast: "CI", cotedivoire: "CI", drcongo: "CD", congodr: "CD", democraticrepublicofthecongo: "CD", congo: "CG", republicofthecongo: "CG", capeverde: "CV", caboverde: "CV", gambia: "GM", thegambia: "GM", eswatini: "SZ", swaziland: "SZ", saotomeandprincipe: "ST", guineabissau: "GW", equatorialguinea: "GQ", centralafricanrepublic: "CF", southsudan: "SS" };
const isoOf = (name) => ALIAS[norm(name)] ?? AFRICA_COUNTRY_LIST.find((c) => norm(c.name) === norm(name))?.iso ?? null;

/* Clubes: búsqueda en todas nuestras ligas masculinas; el país del estadio (API core de ESPN) solo desempata. */
const GENERIC = new Set(["fc", "sc", "ac", "as", "cs", "us", "club", "sportive", "sportif", "sportiv", "sporting", "sport", "sports", "de", "du", "la", "le", "les", "des", "of", "the", "athletic", "association", "associacao", "olympique", "olympic", "es", "rs", "rsb", "oc", "jsk", "afc", "sa", "cf", "fk", "ss", "stars", "star", "football", "academy"]);
const FIX = { esperence: "esperance", medani: "madani" };
const tokens = (s) => String(s).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().split(/[^a-z0-9]+/).map((w) => FIX[w] ?? w).filter((w) => w.length >= 3 && !GENERIC.has(w));
/** Nombres sin palabras en común con los nuestros. */
// Los clubes sudaneses juegan como locales en Libia (guerra): el país del estadio no sirve para ellos.
const CLUB_ALIAS = {
  "maghreb as de fes": ["MA", "MAS"], "esperence sportive de zarzis": ["TN", "ES Zarzis"], "raja casablanca": ["MA", "Raja CA"],
  "al hilal omdurman": ["SD", "Al-Hilal"], "al-merrikh": ["SD", "Al-Merrikh"], "colombe sportiv du dja et lobo": ["CM", "Colombe Sportive"],
};
/** País de clubes sin estadio en ESPN (o que juegan fuera de su país), para su escudo de federación. */
const CLUB_COUNTRY = { KVZ: "TZ", "KMKM FC": "TZ", "Singida Black Stars": "TZ", "El Merriekh Bentiu": "SS", "Al Hilal Port Sudan": "SD", "Rahimo FC": "BF", "Diambars de Saly": "SN", "Welwalo Adigrat": "ET", "DC Virunga": "CD", "AFAD Plateau": "CI" };
const countryCache = new Map();
const clubCountry = async (slug, id) => {
  if (!countryCache.has(id)) {
    const j = await get(`https://sports.core.api.espn.com/v2/sports/soccer/leagues/${slug}/teams/${id}`);
    countryCache.set(id, isoOf(j?.venue?.address?.country) ?? null);
    await sleep(80);
  }
  return countryCache.get(id);
};
const ALL_CLUBS = Object.entries(COUNTRY_LEAGUES).flatMap(([iso, c]) => c.leagues.flatMap((l) => l.teams.map(([n]) => ({ iso, n, slug: n.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""), tk: tokens(n) }))));
/**
 * Club de nuestras ligas: nombre exacto (si está en varios países, desempata
 * el país del estadio) o, si no, el único con suficientes palabras distintivas
 * en común (todas las del nombre de ESPN, hasta 2).
 */
const clubIn = (venueIso, name) => {
  const alias = CLUB_ALIAS[String(name).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase()];
  if (alias) return { iso: alias[0], club: { name: alias[1] } };
  const slug = String(name).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const exact = ALL_CLUBS.filter((c) => c.slug === slug);
  const pick = (list) => (list.length === 1 ? list[0] : list.find((c) => c.iso === venueIso) ?? null);
  let hit = exact.length ? pick(exact) : null;
  if (!hit && !exact.length) {
    const mine = new Set(tokens(name));
    const scored = ALL_CLUBS.map((c) => ({ ...c, s: c.tk.filter((w) => mine.has(w)).length, need: Math.min(2, mine.size) }))
      .filter((c) => c.s > 0 && c.s >= c.need).sort((a, b) => b.s - a.s);
    const top = scored.filter((c) => c.s === scored[0]?.s);
    hit = top.length ? pick(top) : null;
  }
  return hit ? { iso: hit.iso, club: { name: hit.n } } : null;
};

const STATUS = (t) => (t.completed ? "FT" : t.state === "in" ? "LIVE" : /postpon/i.test(t.description ?? "") ? "PST" : /cancel/i.test(t.description ?? "") ? "CANC" : "NS");
const months = (from, to) => {
  const out = [];
  const d = new Date(Date.UTC(from.getUTCFullYear(), from.getUTCMonth(), 1));
  while (d <= to) { out.push(`${d.getUTCFullYear()}${String(d.getUTCMonth() + 1).padStart(2, "0")}`); d.setUTCMonth(d.getUTCMonth() + 1); }
  return out;
};
const stat = (e, n) => e.stats.find((s) => s.name === n)?.value ?? null;

const out = {};
for (const comp of COMPETITIONS) {
  const base = `https://site.api.espn.com/apis/site/v2/sports/soccer/${comp.slug}`;
  const sb = await get(`${base}/scoreboard`);
  const L = sb?.leagues?.[0];
  if (!L) { console.log("sin datos", comp.code); continue; }
  const season = L.season;
  const start = new Date(season.startDate);
  // Clubes: también el año anterior, para tener la edición pasada y su campeón.
  const from = comp.kind === "club" ? new Date(Date.UTC(NOW.getUTCFullYear() - 1, NOW.getUTCMonth(), 1)) : start;
  const seen = sb.events?.[0]?.date ? new Date(sb.events[0].date) : null;
  const end = Math.max(new Date(season.endDate).getTime(), seen ? seen.getTime() + 31 * 864e5 : 0);
  const to = new Date(Math.min(end, NOW.getTime() + 75 * 864e5));
  const events = new Map();
  for (const m of months(from, to)) {
    const j = await get(`${base}/scoreboard?dates=${m}&limit=1000`);
    for (const e of j?.events ?? []) events.set(e.id, e);
    await sleep(120);
  }
  const team = async (x) => {
    const t = { id: x.team.id, name: x.team.displayName, abbr: x.team.abbreviation ?? null, score: x.score != null && x.score !== "" ? Number(x.score) : null };
    if (x.shootoutScore != null) t.pens = Number(x.shootoutScore);
    if (comp.kind === "national") t.iso = isoOf(x.team.displayName);
    else {
      t.country = CLUB_COUNTRY[x.team.displayName] ?? await clubCountry(comp.slug, x.team.id);
      const hit = clubIn(t.country, x.team.displayName);
      if (hit) { t.clubIso = hit.iso; t.club = hit.club.name; }
    }
    return t;
  };
  const matches = (await Promise.all([...events.values()].map(async (e) => {
    const c = e.competitions[0];
    const [h, a] = ["home", "away"].map((ha) => c.competitors.find((x) => x.homeAway === ha) ?? c.competitors[ha === "home" ? 0 : 1]);
    return {
      id: e.id, date: e.date, season: e.season?.year ?? season.year, round: e.season?.slug ?? null,
      status: STATUS(c.status.type), venue: c.venue?.fullName ?? null,
      home: await team(h), away: await team(a),
    };
  }))).sort((x, y) => x.date.localeCompare(y.date));
  // Grupos (clasificación de la edición en curso)
  const st = await get(`https://site.api.espn.com/apis/v2/sports/soccer/${comp.slug}/standings`);
  const groups = (await Promise.all((st?.children ?? []).map(async (g) => ({
    name: g.name,
    rows: (await Promise.all((g.standings?.entries ?? []).map(async (e) => ({
      ...(await team({ team: e.team, score: null })),
      rank: stat(e, "rank"), pld: stat(e, "gamesPlayed"), w: stat(e, "wins"), d: stat(e, "ties"), l: stat(e, "losses"),
      gf: stat(e, "pointsFor"), ga: stat(e, "pointsAgainst"), gd: stat(e, "pointDifferential"), pts: stat(e, "points"),
    })))).map(({ score, ...r }) => { void score; return r; }).sort((x, y) => (x.rank ?? 99) - (y.rank ?? 99)),
  })))).filter((g) => g.rows.length);
  // Logo
  const logo = L.logos?.[0]?.href;
  if (logo) {
    const r = await fetch(logo).catch(() => null);
    if (r?.ok) {
      const dest = path.resolve(`public/logos/competitions/${comp.code}.png`);
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      fs.writeFileSync(dest, Buffer.from(await r.arrayBuffer()));
    }
  }
  out[comp.code] = {
    ...comp, name: L.name, edition: season.displayName, seasonYear: season.year,
    start: season.startDate, end: season.endDate, logo: Boolean(logo), groups, matches,
    source: { name: "ESPN", url: `https://www.espn.com/soccer/league/_/name/${comp.slug}` }, fetched: NOW.toISOString().slice(0, 10),
  };
  const unlinked = new Set(matches.flatMap((m) => [m.home, m.away]).filter((t) => (comp.kind === "national" ? !t.iso : !t.club)).map((t) => t.name));
  console.log(comp.code, L.name, season.displayName, "· partidos", matches.length, "· grupos", groups.length, "· sin enlazar", unlinked.size, [...unlinked].slice(0, 8).join(", "));
}
const dest = path.resolve("src/features/competitions/data/international.json");
fs.mkdirSync(path.dirname(dest), { recursive: true });
fs.writeFileSync(dest, JSON.stringify(out) + "\n");
