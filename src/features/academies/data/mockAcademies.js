import { COUNTRY_LEAGUES, clubSlug } from "../../country/data/countryLeagues";
import { AFRICA_COUNTRY_LIST } from "../../map/data/africaCountries";
import { teamOf } from "../../nationalTeams/data/teams";
import { rngOf } from "../../country/data/clubMatches";
import FIFA_REFEREES from "../../directories/data/fifaReferees.json";

/*
 * Academias generadas para los países con pocas academias reales, y datos
 * generados para los campos que la fuente no da en las reales. Todo es
 * determinista (misma academia → mismos datos) y sin repetir: nombres, ciudades
 * y clubes asociados se reparten sin reemplazo dentro de cada país.
 * Los campos generados se listan en `mock` (no se muestran como tales).
 */

const LANG = {
  fr: ["DZ", "MA", "TN", "BJ", "BF", "BI", "CF", "TD", "KM", "CG", "CD", "CI", "DJ", "GA", "GN", "MG", "ML", "MR", "NE", "SN", "TG", "CM"],
  pt: ["AO", "CV", "GW", "MZ", "ST"],
  es: ["GQ"],
};
const langOf = (iso) => Object.keys(LANG).find((l) => LANG[l].includes(iso)) ?? "en";

const TEMPLATES = {
  en: ["{city} Football Academy", "{city} Soccer Academy", "{club} Youth Academy", "{city} Rising Stars Academy", "{city} Elite Football School", "Future Champions {city}", "{city} Young Talents FA", "{club} Academy"],
  fr: ["Académie de Football de {city}", "Centre de Formation de {city}", "Académie {club}", "École de Football de {city}", "Espoirs de {city}", "Centre de Formation {club}", "Académie Jeunes Talents de {city}", "Étoiles de {city} Académie"],
  pt: ["Academia de Futebol de {city}", "Escola de Futebol de {city}", "Academia {club}", "Centro de Formação de {city}", "Esperanças de {city}", "Academia Jovens Talentos de {city}"],
  es: ["Academia de Fútbol de {city}", "Escuela de Fútbol de {city}", "Academia {club}", "Cantera de {city}"],
};
const COMPETITION = {
  en: (n) => `National U${n} Championship`,
  fr: (n) => `Championnat national U${n}`,
  pt: (n) => `Campeonato Nacional Sub-${n}`,
  es: (n) => `Campeonato Nacional Sub-${n}`,
};
// Ciudades reales de los países cuyos listados de liga no indican la ciudad.
const EXTRA_CITIES = {
  CF: ["Bangui", "Bimbo", "Berbérati", "Bambari", "Bouar"], CG: ["Brazzaville", "Pointe-Noire", "Dolisie", "Nkayi", "Owando"],
  ER: ["Asmara", "Keren", "Massawa", "Mendefera", "Assab"], SZ: ["Mbabane", "Manzini", "Lobamba", "Siteki", "Nhlangano"],
  KE: ["Nairobi", "Mombasa", "Kisumu", "Nakuru", "Eldoret", "Thika"], SO: ["Mogadishu", "Hargeisa", "Kismayo", "Baidoa", "Bosaso"],
  ZM: ["Lusaka", "Ndola", "Kitwe", "Kabwe", "Chingola", "Livingstone"],
};
// Perfiles de academia por categorías (de base a élite): cada academia toma uno
// o dos contiguos, así las categorías varían y el filtro por edad discrimina.
const AGE_PROFILES = [[7, 9], [9, 11], [11, 13], [13, 15], [15, 17], [17, 19], [19, 21], [17, 20]];

const slug = (s) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const shuffle = (r, arr) => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};

/** Clubes de la 1.ª división de un país con su ciudad. */
const clubsOf = (iso) => {
  const d1 = COUNTRY_LEAGUES[iso]?.leagues.find((l) => l.teams.length);
  return d1 ? d1.teams.map(([name, city]) => ({ name, city, league: d1 })) : [];
};

/** Campos generados para una academia (los que falten). */
const fill = (a, { r, lang, clubs, country }) => {
  const mock = [];
  const out = { ...a };
  const set = (k, v) => { out[k] = v; mock.push(k); };
  if (!out.city) set("city", clubs.find((c) => c.city)?.city ?? EXTRA_CITIES[a.iso]?.[0] ?? country.name);
  if (!out.founded) set("founded", 1990 + Math.floor(r() * 32));
  if (!out.gender) { const x = r(); set("gender", x < 0.6 ? "M" : x < 0.85 ? "mixed" : "F"); }
  if (!out.ageGroups?.length) {
    const i = Math.floor(r() * AGE_PROFILES.length);
    const groups = r() < 0.3 ? [...AGE_PROFILES[i], ...AGE_PROFILES[(i + 1) % AGE_PROFILES.length]] : AGE_PROFILES[i];
    set("ageGroups", [...new Set(groups)].sort((a, b) => a - b));
  }
  if (!out.club) {
    const local = clubs.filter((c) => c.city && c.city === out.city);
    const pick = local.length ? local[Math.floor(r() * local.length)] : null;
    if (pick) set("club", { league: pick.league.id, leagueName: pick.league.name, club: clubSlug(pick.name), clubName: pick.name });
  }
  if (!out.leagues?.length) set("leagues", out.ageGroups.filter((n) => n >= 13).slice(-2).map(COMPETITION[lang]));
  if (!out.founder) set("founder", out.club?.clubName ?? teamOf(a.iso, "men")?.association ?? `${country.name} Football Federation`);
  if (!out.website) set("website", `www.${slug(out.name).replace(/-/g, "")}.example`);
  if (!out.description) set("description", `${out.name} is a youth football academy in ${out.city}, ${country.name}, founded in ${out.founded}. It trains ${out.gender === "F" ? "girls" : out.gender === "mixed" ? "boys and girls" : "boys"} in the ${out.ageGroups.map((n) => `U${n}`).join(", ")} age groups.`);
  out.mock = [...(a.mock ?? []), ...mock];
  return out;
};

/**
 * Lista completa: las reales (con los huecos rellenados) y, en cada país con
 * menos de las que le corresponden (según su número de clubes, entre 3 y 6),
 * academias generadas hasta completarlo.
 */
export const completeAcademies = (real) => {
  const out = [];
  // nombres sin repetir en todo el continente
  const used = new Set(real.map((a) => slug(a.name)));
  for (const country of AFRICA_COUNTRY_LIST) {
    const iso = country.iso;
    const r = rngOf(`academies:${iso}`);
    const lang = langOf(iso);
    const clubs = clubsOf(iso);
    const mine = real.filter((a) => a.iso === iso);
    for (const a of mine) out.push(fill(a, { r: rngOf(`academy:${a.id}`), lang, clubs, country }));
    const target = Math.max(3, Math.min(6, Math.round(clubs.length / 3)));
    const cities = shuffle(r, [...new Set([...clubs.map((c) => c.city).filter(Boolean), ...(EXTRA_CITIES[iso] ?? [])])]);
    const clubPool = shuffle(r, clubs);
    const templates = shuffle(r, TEMPLATES[lang]);
    for (let i = 0, k = 0; mine.length + i < target && k < 40; k++) {
      const tpl = templates[k % templates.length];
      const needsClub = tpl.includes("{club}");
      const club = needsClub ? clubPool.shift() : null;
      const city = needsClub ? club?.city : cities[(i + Math.floor(k / templates.length)) % Math.max(cities.length, 1)];
      if ((needsClub && !club) || (!needsClub && !city)) continue;
      const name = tpl.replace("{city}", city).replace("{club}", club?.name ?? "");
      if (used.has(slug(name))) continue;
      used.add(slug(name));
      const base = {
        id: `${slug(name)}-${iso.toLowerCase()}`, name, iso, city: city ?? club?.city ?? null,
        founded: null, founder: null, website: null, gender: null, leagues: [], ageGroups: [], squad: [],
        club: club ? { league: club.league.id, leagueName: club.league.name, club: clubSlug(club.name), clubName: club.name } : null,
        description: null, wiki: null, revised: null, mock: ["academy"],
      };
      out.push(fill(base, { r: rngOf(`academy:${base.id}`), lang, clubs, country }));
      i++;
    }
  }
  return out;
};

/**
 * Plantilla generada para una academia: nombres combinados (nombre + apellido)
 * de jugadores reales del país, sin repetir y sin coincidir con un jugador real.
 * `pool`: [{ name, nat }] de las plantillas de los clubes del país.
 */
export const mockAcademySquad = (academy, pool, nat) => {
  const r = rngOf(`squad:${academy.id}`);
  const real = new Set(pool.map((p) => p.name));
  const parts = pool.map((p) => p.name.split(" ")).filter((p) => p.length >= 2);
  const firsts = [...new Set(parts.map((p) => p[0]))], lasts = [...new Set(parts.map((p) => p.slice(1).join(" ")))];
  if (firsts.length < 5 || lasts.length < 5) return [];
  const POS = ["GK", "GK", "DF", "DF", "DF", "DF", "DF", "MF", "MF", "MF", "MF", "MF", "FW", "FW", "FW", "FW"];
  const names = new Set();
  const squad = [];
  for (let i = 0, guard = 0; squad.length < POS.length && guard < 500; guard++) {
    const name = `${firsts[Math.floor(r() * firsts.length)]} ${lasts[Math.floor(r() * lasts.length)]}`;
    if (names.has(name) || real.has(name)) continue;
    names.add(name);
    squad.push([String(i + 1), POS[i], nat, name]);
    i++;
  }
  return squad;
};

/** Nombres reales del país en la lista FIFA de árbitros ("APELLIDO Nombre" → "Nombre Apellido"). */
export const refereeNamePool = (iso) => (FIFA_REFEREES[iso]?.officials ?? []).map(([full]) => {
  const words = full.split(" ");
  const last = words.filter((w) => w === w.toUpperCase() && /\p{L}/u.test(w));
  const first = words.filter((w) => !last.includes(w));
  const cap = (w) => w.charAt(0) + w.slice(1).toLowerCase();
  return { name: [...first, ...last.map(cap)].join(" ") };
}).filter((p) => p.name.split(" ").length >= 2);

/**
 * Plantillas por categoría de una academia: [{ age, squad, real }] con
 * `squad` = [{ no, pos, nat, name, born }]. La plantilla real de la fuente (si
 * la hay) es la de la categoría más alta; el resto se genera por categoría
 * (semilla academia + categoría), sin repetir nombres entre categorías, con
 * edades de la categoría (U13 → 12 o 13 años). Sin categorías publicadas,
 * una sola plantilla (age null).
 */
export const academySquads = (academy, pool, nat, now = 2026) => {
  const ages = [...academy.ageGroups].sort((a, b) => a - b);
  const real = academy.squad.map(([no, pos, n, name]) => ({ no: no ?? null, pos, nat: n ?? nat, name, born: null }));
  if (!ages.length) {
    const squad = real.length ? real : mockAcademySquad(academy, pool, nat).map(([no, pos, n, name]) => ({ no, pos, nat: n, name, born: null }));
    return [{ age: null, squad, real: real.length > 0 }];
  }
  const used = new Set(real.map((p) => p.name));
  return ages.map((age, i) => {
    if (real.length && i === ages.length - 1) return { age, squad: real, real: true };
    const r = rngOf(`academy-age:${academy.id}:${age}`);
    const rows = mockAcademySquad({ ...academy, id: `${academy.id}:U${age}` }, [...pool, ...[...used].map((name) => ({ name }))], nat)
      .filter(([, , , name]) => !used.has(name));
    rows.forEach(([, , , name]) => used.add(name));
    return {
      age,
      real: false,
      squad: rows.map(([no, pos, n, name]) => ({ no, pos, nat: n, name, born: now - age + (r() < 0.5 ? 1 : 0) })),
    };
  });
};
