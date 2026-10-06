import { rngOf } from "../../country/data/clubMatches";
import { clubSlug } from "../../country/data/countryLeagues";
import { FIFA_CODES } from "../../country/data/fifaCodes";

/*
 * Plantillas de los clubes de una liga femenina, en la misma forma que
 * data/squads/<iso>.json ({ club: { coach, squad: [[dorsal, pos, nac, nombre, rol?]] } })
 * para que club y jugadora usen las mismas vistas:
 * - reales: las internacionales de la selección del país (convocatoria de
 *   Wikipedia) cuyo club es ese club;
 * - el resto, generadas (determinista por club): nombres que combinan nombres
 *   y apellidos de las internacionales del país (nunca una persona real
 *   completa). Las filas generadas llevan "mock" en el rol.
 */

const SHAPE = { GK: 3, DF: 7, MF: 7, FW: 5 };
const sameClub = (a, b) => {
  const x = clubSlug(String(a).trim()), y = clubSlug(String(b).trim()).replace(/-(women|ladies|queens|feminin|feminines|wfc)$/, "");
  return x === y || x.startsWith(`${y}-`) || y.startsWith(`${x}-`);
};

/** `nt`: nationalSquads.json completo. Devuelve { club: { coach, squad, mock } }. */
export const womenSquadsFor = (iso, league, nt) => {
  const up = String(iso).toUpperCase();
  const code = FIFA_CODES[up] ?? null;
  const national = nt[up]?.women?.players ?? [];
  const pool = national.length >= 12 ? national : Object.values(nt).flatMap((x) => x?.women?.players ?? []);
  const firsts = [...new Set(pool.map((p) => p.name.split(" ")[0]).filter(Boolean))];
  const lasts = [...new Set(pool.map((p) => p.name.split(" ").slice(1).join(" ")).filter(Boolean))];
  const realNames = new Set(Object.values(nt).flatMap((x) => (x?.women?.players ?? []).map((p) => p.name)));
  const used = new Set();
  const out = {};
  for (const [club] of league.teams) {
    const r = rngOf(`women-squad:${up}:${club}`);
    const reals = national.filter((p) => p.club && sameClub(p.club, club));
    const squad = [];
    let no = 1;
    for (const pos of Object.keys(SHAPE)) {
      const mine = reals.filter((p) => p.pos === pos);
      for (const p of mine) { squad.push([String(no++), pos, code, p.name, p.captain ? "captain" : null]); used.add(p.name); }
      for (let i = mine.length; i < SHAPE[pos]; i++) {
        let name = null;
        for (let k = 0; k < 40 && !name; k++) {
          const n = `${firsts[Math.floor(r() * firsts.length)]} ${lasts[Math.floor(r() * lasts.length)]}`;
          if (!realNames.has(n) && !used.has(n)) name = n;
        }
        if (!name) continue;
        used.add(name);
        squad.push([String(no++), pos, code, name, "mock"]);
      }
    }
    out[club] = { coach: null, squad, mock: ["squad"] };
  }
  return out;
};
