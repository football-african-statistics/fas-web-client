// Lectura de la convocatoria del wikitexto de Wikipedia: {{nat fs g player}}, {{nat fs player}}
// y la variante "no caps" (sin partidos ni goles, habitual en selecciones femeninas).
export const cleanWiki = (s) => String(s ?? "")
  .replace(/<ref[^>]*\/>/gi, "").replace(/<ref[\s\S]*?<\/ref>/gi, "").replace(/<!--[\s\S]*?-->/g, "")
  .replace(/\{\{\s*(?:sortname)\s*\|([^|}]*)\|([^|}]*)[^}]*\}\}/gi, "$1 $2")
  .replace(/\{\{\s*(?:nowrap|small)\s*\|([^{}]*)\}\}/gi, "$1")
  .replace(/\{\{[^{}]*\}\}/g, "").replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, "$1")
  .replace(/'''?/g, "").replace(/<[^>]+>/g, "").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();
export const parseParams = (body) => {
  const out = {}; let depth = 0, buf = "";
  const flush = () => { const eq = buf.indexOf("="); if (eq > 0) out[buf.slice(0, eq).trim().toLowerCase()] = buf.slice(eq + 1).trim(); buf = ""; };
  for (let i = 0; i < body.length; i++) {
    const c = body[i], n = body[i + 1];
    if ((c === "[" && n === "[") || (c === "{" && n === "{")) { depth++; buf += c + n; i++; continue; }
    if ((c === "]" && n === "]") || (c === "}" && n === "}")) { depth--; buf += c + n; i++; continue; }
    if (c === "|" && depth === 0) { flush(); continue; }
    buf += c;
  }
  flush();
  return out;
};
/** Fecha de nacimiento de {{birth date and age2|ref…|AAAA|M|D}} o {{birth date and age|AAAA|M|D}}. */
export const birthOf = (age) => {
  const m = String(age ?? "").match(/\{\{\s*birth date and age(2)?\s*\|([^}]*)\}\}/i);
  if (!m) return null;
  const nums = m[2].split("|").map((x) => x.trim()).filter((x) => /^\d+$/.test(x)).map(Number);
  const [y, mo, d] = m[1] ? nums.slice(3, 6) : nums.slice(0, 3);
  return y && mo && d ? `${y}-${String(mo).padStart(2, "0")}-${String(d).padStart(2, "0")}` : null;
};
export const squadOf = (wt) => {
  const players = [];
  for (const m of wt.matchAll(/\{\{\s*nat fs (?:g )?player(?: no caps)?\s*\|/gi)) {
    let depth = 1, i = m.index + m[0].length;
    for (; i < wt.length - 1 && depth > 0; i++) {
      if (wt[i] === "{" && wt[i + 1] === "{") { depth++; i++; } else if (wt[i] === "}" && wt[i + 1] === "}") { depth--; if (depth === 0) break; i++; }
    }
    const p = parseParams(wt.slice(m.index + m[0].length, i));
    const name = cleanWiki(p.name);
    if (!name || /[|=]/.test(name)) continue;
    const pos = { GK: "GK", DF: "DF", MF: "MF", FW: "FW" }[String(cleanWiki(p.pos)).toUpperCase()] ?? null;
    const num = (v) => { const n = parseInt(cleanWiki(v), 10); return Number.isFinite(n) ? n : null; };
    players.push({
      no: num(p.no), pos, name, born: birthOf(p.age), caps: num(p.caps), goals: num(p.goals),
      club: cleanWiki(p.club) || null, clubNat: cleanWiki(p.clubnat) || null,
      captain: /captain|\(c\)/i.test(p.other ?? "") || /\(captain\)|\(c\)/i.test(p.name ?? ""),
    });
  }
  const seen = new Set();
  return players.filter((pl) => (seen.has(pl.name) ? false : seen.add(pl.name)));
};

