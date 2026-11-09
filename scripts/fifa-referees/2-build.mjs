// Lista FIFA de árbitros internacionales → src/features/directories/data/fifaReferees.json
import fs from "node:fs";
import { fileURLToPath } from "node:url";
const OUT = process.env.OUT_DIR ?? fileURLToPath(new URL(".cache", import.meta.url));
fs.mkdirSync(OUT, { recursive: true });
const raw = JSON.parse(fs.readFileSync(OUT + "/referees.json", "utf8"));
const ROLE = {
  "Referee": "referee", "Assistant Referee": "assistant", "Video Match Official": "vmo",
  "Futsal Referee": "futsal", "Beach Soccer Referee": "beach",
};
const out = {};
const unknownRoles = new Set();
for (const [iso, v] of Object.entries(raw)) {
  if (!v) continue;
  out[iso] = {
    year: v.year,
    source: v.source,
    officials: v.officials.map((o) => {
      const roles = o.role.split(/\n+/).map((r) => r.trim()).filter(Boolean).map((r) => { if (!ROLE[r]) unknownRoles.add(r); return ROLE[r] ?? r; });
      return [o.name, roles, o.since, o.gender];
    }),
  };
}
if (unknownRoles.size) throw new Error("roles sin mapear: " + [...unknownRoles].join(", "));
fs.writeFileSync("src/features/directories/data/fifaReferees.json", JSON.stringify(out) + "\n");
const tot = Object.values(out).reduce((n, v) => n + v.officials.length, 0);
console.log("countries:", Object.keys(out).length, "officials:", tot);
