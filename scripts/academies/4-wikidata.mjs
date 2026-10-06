// Paso 4: añade a academies.json las academias de fútbol africanas que están en
// Wikidata y no salieron de las categorías de Wikipedia (pasos 1-3).
// Criterio: deporte = fútbol (P641 Q2736), país africano (P17 → P30 Q15) y nombre
// de academia/centro de formación. Se excluyen estadios, ministerios,
// selecciones, temporadas y federaciones juveniles.
import fs from "node:fs";

const FILE = "src/features/academies/data/academies.json";
const UA = { "User-Agent": "FAS-web-client data import (contact: vizmar.vizcaino@gmail.com)", Accept: "application/sparql-results+json" };
const Q = `SELECT DISTINCT ?a ?aLabel ?iso ?inception ?web ?locLabel ?hqLabel ?article WHERE {
  ?a wdt:P17 ?country . ?country wdt:P30 wd:Q15 ; wdt:P297 ?iso .
  ?a wdt:P641 wd:Q2736 .
  ?a rdfs:label ?l . FILTER(LANG(?l) = "en")
  FILTER(REGEX(?l, "academ|centre de formation|centro de forma|football school|soccer school", "i"))
  OPTIONAL { ?a wdt:P571 ?inception } OPTIONAL { ?a wdt:P856 ?web }
  OPTIONAL { ?a wdt:P131 ?loc } OPTIONAL { ?a wdt:P159 ?hq }
  OPTIONAL { ?article schema:about ?a ; schema:isPartOf <https://en.wikipedia.org/> }
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en,fr,pt". }
}`;
const EXCLUDE = /stadium|ministry|national|season|championship|association|federation|police|military/i;

const slug = (s) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const norm = (s) => slug(s).replace(/-(fc|sc|f-c)$/, "");
const j = await fetch("https://query.wikidata.org/sparql?query=" + encodeURIComponent(Q), { headers: UA }).then((r) => r.json());
const academies = JSON.parse(fs.readFileSync(FILE, "utf8"));
const have = new Set(academies.map((a) => norm(a.name)));
let added = 0;
for (const r of j.results.bindings) {
  // "Akim Oda Sunderland Football Academy, Ghana" → sin el país
  const name = r.aLabel.value.replace(/,\s*[A-Z][a-z]+$/, "");
  if (EXCLUDE.test(name) || /^Q\d+$/.test(name) || have.has(norm(name))) continue;
  have.add(norm(name));
  const web = r.web?.value?.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "") ?? null;
  academies.push({
    id: slug(name),
    name,
    iso: r.iso.value.toUpperCase(),
    city: r.locLabel?.value && !/^Q\d+$/.test(r.locLabel.value) ? r.locLabel.value : r.hqLabel?.value ?? null,
    founded: r.inception?.value?.slice(0, 4) ? Number(r.inception.value.slice(0, 4)) : null,
    founder: null,
    website: web,
    gender: /women|ladies|girls|féminin/i.test(name) ? "F" : null,
    leagues: [],
    ageGroups: [],
    squad: [],
    club: null,
    description: null,
    wiki: r.article?.value ?? null,
    revised: null,
    source: "wikidata",
  });
  added++;
}
fs.writeFileSync(FILE, JSON.stringify(academies, null, 1) + "\n");
console.log({ added, total: academies.length });
