// Selecciones → src/features/nationalTeams/data/{nationalTeams,nationalSquads}.json
// nationalTeams.json: ficha estructurada (ligera, para listados).
// nationalSquads.json: convocatorias (se cargan bajo demanda en la ficha).
import fs from "node:fs";
import { fileURLToPath } from "node:url";
const OUT = process.env.OUT_DIR ?? fileURLToPath(new URL(".cache", import.meta.url));
const raw = JSON.parse(fs.readFileSync(OUT + "/national-teams.json", "utf8"));
const DEST = "src/features/nationalTeams/data";
fs.mkdirSync(DEST, { recursive: true });

const pick = (info, ...keys) => { for (const k of keys) if (info[k]) return info[k]; return null; };
/** "26 (20 July 2026)" → { value: 26, date: "20 July 2026" } */
const rank = (v) => {
  if (!v) return null;
  const m = v.match(/^(\d+)\s*(?:\((.*)\))?/);
  return m ? { value: Number(m[1]), date: m[2]?.trim() || null } : null;
};
/** "21 (first in 1963)" → { count: 21, first: 1963, last?: 2018 } */
const apps = (v) => {
  if (!v) return null;
  const n = v.match(/^(\d+)/)?.[1];
  return { count: n ? Number(n) : null, first: v.match(/first in (\d{4})/)?.[1] ?? null, last: v.match(/last in (\d{4})/)?.[1] ?? null };
};
const NOT_COMPETITIONS = /ranking|elo/i;

const teams = {};
const squads = {};
const stats = { teams: 0, withSquad: 0, players: 0 };
for (const [iso, byGender] of Object.entries(raw)) {
  for (const [gender, t] of Object.entries(byGender ?? {})) {
    if (!t) continue;
    const info = t.info;
    const competitionNames = [...new Set(Object.keys(info).filter((k) => / › (Appearances|Best result)$/.test(k)).map((k) => k.split(" › ")[0]))]
      .filter((name) => !NOT_COMPETITIONS.test(name));
    const entry = {
      title: t.title, wiki: t.wiki, revised: t.revised,
      nickname: pick(info, "Nickname", "Nickname(s)"),
      association: pick(info, "Association"),
      confederation: pick(info, "Confederation"),
      subConfederation: pick(info, "Sub-confederation"),
      coach: pick(info, "Head coach", "Coach", "Manager"),
      captain: pick(info, "Captain"),
      mostCaps: pick(info, "Most caps"),
      topScorer: pick(info, "Top scorer"),
      stadium: pick(info, "Home stadium"),
      fifaCode: pick(info, "FIFA code", "FIFA Code"),
      ranking: {
        current: rank(pick(info, "FIFA ranking › Current")),
        highest: rank(pick(info, "FIFA ranking › Highest")),
        lowest: rank(pick(info, "FIFA ranking › Lowest")),
      },
      firstMatch: pick(info, "First international"),
      biggestWin: pick(info, "Biggest win"),
      biggestDefeat: pick(info, "Biggest defeat"),
      competitions: competitionNames.map((name) => ({
        name,
        appearances: apps(info[`${name} › Appearances`]),
        best: info[`${name} › Best result`] ?? null,
      })),
      squadCount: t.squad.length,
    };
    // Valores "vacant"/"Various" se conservan tal cual: son lo que dice la fuente.
    (teams[iso] ??= {})[gender] = entry;
    if (t.squad.length) { (squads[iso] ??= {})[gender] = { note: t.squadNote, players: t.squad }; stats.withSquad++; stats.players += t.squad.length; }
    stats.teams++;
  }
}
fs.writeFileSync(`${DEST}/nationalTeams.json`, JSON.stringify(teams) + "\n");
fs.writeFileSync(`${DEST}/nationalSquads.json`, JSON.stringify(squads) + "\n");
console.log(stats);
