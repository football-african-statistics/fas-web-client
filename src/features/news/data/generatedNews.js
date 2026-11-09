import STANDINGS_INDEX from "../../country/data/standingsIndex.json" with { type: "json" };
import { COUNTRY_LEAGUES, findClub, clubSlug } from "../../country/data/countryLeagues.js";
import { AFRICA_COUNTRIES } from "../../map/data/africaCountries.js";
import { intlCompetition, INTL_CODES, isPlayed, teamKey } from "../../competitions/data/international.js";

/*
 * Noticias generadas a partir de hechos reales que ya tiene FAS (no hay una
 * fuente de noticias reutilizable): resultados, campeones y próximos
 * partidos de las competiciones internacionales (ESPN) y líderes de las ligas
 * (clasificaciones de Wikipedia). Nada inventado: cada noticia cuenta un dato
 * de los datos y enlaza con sus fichas. El texto se arma con plantillas
 * traducidas (news.kinds.*).
 */

export const TODAY = "2026-10-05";
const MONTHS = { January: 1, February: 2, March: 3, April: 4, May: 5, June: 6, July: 7, August: 8, September: 9, October: 10, November: 11, December: 12 };
/** "22 September 2026" → "2026-09-22". */
const isoDate = (s) => {
  const m = /^(\d{1,2}) (\w+) (\d{4})$/.exec(String(s ?? "").trim());
  return m && MONTHS[m[2]] ? `${m[3]}-${String(MONTHS[m[2]]).padStart(2, "0")}-${m[1].padStart(2, "0")}` : null;
};
const day = (iso) => String(iso).slice(0, 10);
const shiftDays = (d, n) => new Date(new Date(`${d}T12:00:00Z`).getTime() + n * 864e5).toISOString().slice(0, 10);

/** Marcador de la final (global si es a ida y vuelta) visto desde el campeón, con los penaltis. */
const finalScore = (f, champ) => {
  const first = teamKey(f.a) === teamKey(champ);
  const [w, l, pw, pl] = first ? [f.ga, f.gb, f.pa, f.pb] : [f.gb, f.ga, f.pb, f.pa];
  return { score: `${w}-${l}`, pens: pw != null && pl != null ? `${pw}-${pl}` : null, legs: f.legs.length };
};

/** Mayor goleada de una lista de partidos jugados. */
const biggestWin = (ms) => ms.filter(isPlayed).sort((a, b) => Math.abs(b.home.score - b.away.score) - Math.abs(a.home.score - a.away.score) || (b.home.score + b.away.score) - (a.home.score + a.away.score))[0] ?? null;

/**
 * Noticias: [{ id, date, cat ("international" | "league"), kind, params,
 * logo, comp?, matches?, team?, links: [{ key, to }] }], las más recientes primero.
 */
const build = () => {
  const out = [];
  for (const code of INTL_CODES) {
    const c = intlCompetition(code);
    if (!c) continue;
    const compPath = (e, extra = "") => `/international/${c.code}${e === c.editions[0] ? (extra ? `?${extra}` : "") : `?ed=${e.season}${extra ? `&${extra}` : ""}`}`;
    for (const e of c.editions) {
      const base = { cat: "international", logo: c.logo, comp: c.code, gender: c.gender, params: { comp: c.short, edition: e.label } };
      // Campeón
      if (e.champion && e.final) {
        const last = e.final.legs.at(-1);
        out.push({
          ...base, id: `${c.code}-${e.season}-champion`, kind: "champion", date: day(last.date), team: e.champion, matches: e.final.legs,
          params: { ...base.params, champion: e.champion, runnerUp: e.runnerUp, ...finalScore(e.final, e.champion) },
          links: [{ key: "competition", to: compPath(e) }, { key: "knockout", to: compPath(e, "tab=knockout") }],
        });
      }
      // Última ronda con partidos jugados (de la edición en juego o de la última)
      const played = e.rounds.filter((r) => r.matches.some(isPlayed));
      const lastRound = played.at(-1);
      if (lastRound && !(lastRound.key === "final" && e.champion)) {
        const done = lastRound.matches.filter(isPlayed);
        const big = biggestWin(done);
        out.push({
          ...base, id: `${c.code}-${e.season}-${lastRound.id}`, kind: "round", date: day(done.at(-1).date), matches: done.slice(-12), team: big ? (big.home.score >= big.away.score ? big.home : big.away) : null,
          params: { ...base.params, round: lastRound.key, n: done.length, goals: done.reduce((s, m) => s + m.home.score + m.away.score, 0), big },
          links: [{ key: "competition", to: compPath(e) }, { key: "matches", to: compPath(e, `tab=matches&round=${lastRound.id}`) }],
        });
      }
      // Próxima ronda (previa)
      const next = e.rounds.find((r) => r.matches.some((m) => m.status === "NS"));
      if (next) {
        const ns = next.matches.filter((m) => m.status === "NS");
        const first = day(ns[0].date);
        out.push({
          ...base, id: `${c.code}-${e.season}-${next.id}-preview`, kind: "preview", date: first > TODAY ? TODAY : shiftDays(first, -2), matches: ns.slice(0, 12),
          params: { ...base.params, round: next.key, n: ns.length, first },
          links: [{ key: "competition", to: compPath(e) }, { key: "matches", to: compPath(e, `tab=matches&round=${next.id}`) }],
        });
      }
      // Primeros de grupo de una fase de grupos terminada
      if (e.groups.length && e.rounds.find((r) => r.id === "group-stage")?.matches.every((m) => isPlayed(m) || m.status === "CANC")) {
        const gs = e.rounds.find((r) => r.id === "group-stage").matches.filter(isPlayed);
        out.push({
          ...base, id: `${c.code}-${e.season}-groups`, kind: "groups", date: day(gs.at(-1).date), groups: e.groups, team: e.groups[0].rows[0],
          params: { ...base.params, n: e.groups.length, winners: e.groups.map((g) => g.rows[0]) },
          links: [{ key: "groups", to: compPath(e, "tab=groups") }],
        });
      }
    }
  }
  // Líderes de liga
  for (const [iso, s] of Object.entries(STANDINGS_INDEX)) {
    const date = isoDate(s.updated);
    const country = AFRICA_COUNTRIES[iso];
    const league = COUNTRY_LEAGUES[iso]?.leagues.find((l) => l.id === s.league);
    if (!date || !country || !league || !s.leader) continue;
    const club = findClub(iso, clubSlug(s.leader));
    out.push({
      id: `${iso}-leader-${s.seasons[0]}`, cat: "league", kind: "leader", date, iso, logo: null,
      club: club ? { iso, name: club.name } : null,
      params: { league: league.name, season: s.seasons[0], leader: s.leader, country: country.name },
      links: [
        { key: "standings", to: `/country/${country.slug}/league/${league.id}?tab=standings` },
        ...(club ? [{ key: "club", to: `/country/${country.slug}/club/${clubSlug(club.name)}` }] : []),
      ],
    });
  }
  return out.sort((a, b) => b.date.localeCompare(a.date) || a.id.localeCompare(b.id));
};

let cache = null;
export const generatedNews = () => (cache ??= build());
export const newsById = (id) => generatedNews().find((n) => n.id === id) ?? null;
