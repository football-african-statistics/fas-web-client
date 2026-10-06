// Paso 2: extrae las clasificaciones del HTML descargado y escribe
// src/features/country/data/standings.json.
//
// Por país se elige la temporada más reciente con partidos jugados (en curso o
// terminada) y, si es la de 2026 y está en curso, también la anterior. De cada una se guardan todas sus tablas (fase regular, play-offs,
// grupos/conferencias) con: posición, equipo, PJ, G, E, P, GF, GC, DG, Pts,
// marca de estado ((C) campeón, (R) descendido...), zona (color + texto de
// clasificación/descenso), racha de los últimos 5 partidos si el artículo
// publica "resultados por jornada", fecha de actualización y fuente.
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL, fileURLToPath } from "node:url";
import { JSDOM } from "jsdom";

const ROOT = process.argv[2] ?? process.cwd();
const CACHE = path.join(path.dirname(fileURLToPath(import.meta.url)), ".cache");
const { COUNTRY_LEAGUES } = await import(pathToFileURL(path.join(ROOT, "src/features/country/data/countryLeagues.js")).href);
const seasons = JSON.parse(fs.readFileSync(path.join(CACHE, "seasons.json"), "utf8"));
const squadsCache = path.join(ROOT, "scripts/club-squads/.cache/squads.json");
const squads = fs.existsSync(squadsCache) ? JSON.parse(fs.readFileSync(squadsCache, "utf8")) : {};
const fileOf = (title) => path.join(CACHE, "html", title.replace(/[\\/:*?"<>|]/g, "_") + ".html");

const text = (el) => {
  if (!el) return "";
  const c = el.cloneNode(true);
  c.querySelectorAll("sup, style, .sortkey, .mw-ref, .reference").forEach((n) => n.remove());
  return c.textContent.replace(/\[[a-z0-9 ]+\]/gi, "").replace(/\s+/g, " ").trim();
};
const num = (s) => {
  const v = String(s).replace(/[−–]/g, "-").replace(/[^\d+-]/g, "");
  return v === "" || v === "-" || v === "+" ? null : Number(v);
};
const colorOf = (el) => {
  const m = (el?.getAttribute("style") ?? "").match(/background(?:-color)?\s*:\s*(#[0-9a-f]{3,6}|[a-z]+)/i);
  return m && !/^(inherit|transparent|white|#fff|#ffffff|#f8f9fa)$/i.test(m[1]) ? m[1].toUpperCase() : null;
};
const norm = (s) => String(s ?? "")
  .normalize("NFD").replace(/[̀-ͯ]/g, "")
  .toLowerCase().replace(/\(.*?\)/g, " ").replace(/[^a-z0-9]+/g, " ")
  .replace(/\b(fc|f c|sc|s c|ac|cf|club|football|soccer|sporting|de|du|la|le|les|al|el|the)\b/g, " ")
  .replace(/\s+/g, " ").trim();
const COLS = {
  pos: /^pos/i, team: /^(team|club|équipe)/i, pld: /^(pld|p|mp|gp)$/i, w: /^w$/i, d: /^d$/i, l: /^l$/i,
  gf: /^(gf|f)$/i, ga: /^(ga|a)$/i, gd: /^(gd|\+\/-)$/i, pts: /^pts$/i, note: /(qualif|releg|promot|notes?)/i,
};

/** Cabecera de sección más cercana anterior a la tabla. */
const headingOf = (table) => {
  let el = table;
  while (el) {
    let p = el.previousElementSibling;
    while (p) {
      if (p.matches?.(".mw-heading, h2, h3, h4")) return text(p.querySelector("h2, h3, h4") ?? p).replace(/\s*\[edit\]$/, "");
      p = p.previousElementSibling;
    }
    el = el.parentElement;
  }
  return "";
};

/** Expande rowspan/colspan a una rejilla de celdas. */
const grid = (table) => {
  const rows = [...table.querySelectorAll(":scope > tbody > tr, :scope > tr")];
  const out = [];
  const pending = [];
  rows.forEach((tr, r) => {
    out[r] = out[r] ?? [];
    let c = 0;
    for (const cell of tr.children) {
      while (out[r][c]) c++;
      const rs = Number(cell.getAttribute("rowspan") ?? 1) || 1;
      const cs = Number(cell.getAttribute("colspan") ?? 1) || 1;
      for (let i = 0; i < rs; i++) for (let j = 0; j < cs; j++) {
        out[r + i] = out[r + i] ?? [];
        out[r + i][c + j] = { cell, first: i === 0 && j === 0 };
      }
      c += cs;
    }
  });
  void pending;
  return out;
};

/** Notas bajo la tabla: actualización, fuente y leyenda de las marcas. */
const notesAfter = (table) => {
  let n = table.nextElementSibling;
  for (let k = 0; n && k < 3 && !n.matches(".sports-table-notes, .sports-results-notes"); k++) n = n.nextElementSibling;
  if (!n?.matches(".sports-table-notes")) return {};
  const raw = n.textContent.replace(/\s+/g, " ");
  const updated = raw.match(/(?:Updated to match(?:\(es\))? played on|Updated to)\s+([^.]+?)\./i)?.[1] ?? null;
  const src = n.querySelector("a.external");
  const marks = {};
  for (const m of raw.matchAll(/\(([A-Z])\)\s+([^;()]+?)(?=;|\.|\(|$)/g)) marks[m[1]] = m[2].trim();
  const rules = raw.match(/Rules for classification:\s*([^.]*?)(?:\.|Notes:|$)/i)?.[1]?.trim() ?? null;
  return {
    updated,
    source: src ? { name: text(src), url: src.getAttribute("href") } : null,
    rules,
    marks: Object.keys(marks).length ? marks : null,
  };
};

/** Racha (W/D/L) por equipo de las tablas "resultados por jornada". */
const formByTeam = (doc) => {
  const form = {};
  for (const t of doc.querySelectorAll("table.sportsrbrtable")) {
    for (const tr of t.querySelectorAll("tr")) {
      const head = tr.querySelector("th[scope=row], th.sportsrbrtable-team");
      if (!head) continue;
      const vals = [...tr.querySelectorAll("td")].map((td) => text(td).toUpperCase());
      if (!vals.length || !vals.every((v) => /^(W|D|L|)$/.test(v))) continue;
      const played = vals.filter(Boolean);
      if (played.length) form[text(head)] = played.slice(-5);
    }
  }
  return form;
};

const parseTable = (table, clubOf) => {
  const g = grid(table);
  const header = g[0]?.map((x) => text(x?.cell)) ?? [];
  const idx = {};
  header.forEach((h, i) => { for (const [k, re] of Object.entries(COLS)) if (idx[k] == null && re.test(h)) idx[k] = i; });
  if ([idx.pos, idx.team, idx.pld, idx.pts].some((v) => v == null)) return null;
  const rows = [];
  for (const r of g.slice(1)) {
    const tcell = r[idx.team]?.cell;
    if (!tcell || r[idx.pos]?.cell?.tagName === "TH" && !/^\d/.test(text(r[idx.pos].cell))) continue;
    const name = text(tcell);
    const pld = num(text(r[idx.pld]?.cell));
    if (!name || pld == null || /^TBD$/i.test(name)) continue;
    const status = name.match(/\(([A-Z])(?:,\s*[A-Z])*\)\s*$/)?.[0]?.replace(/[()\s]/g, "").split(",") ?? [];
    const clean = name.replace(/\s*\([A-Z](?:,\s*[A-Z])*\)\s*$/, "").replace(/\*+$/, "").trim();
    const link = tcell.querySelector("a[href^='/wiki/']")?.getAttribute("title") ?? null;
    const noteCell = idx.note != null ? r[idx.note]?.cell : null;
    const row = {
      pos: num(text(r[idx.pos].cell)),
      team: clean,
      club: clubOf(clean, link),
      pld,
      w: num(text(r[idx.w]?.cell)), d: num(text(r[idx.d]?.cell)), l: num(text(r[idx.l]?.cell)),
      gf: num(text(r[idx.gf]?.cell)), ga: num(text(r[idx.ga]?.cell)),
      gd: idx.gd != null ? num(text(r[idx.gd].cell)) : null,
      pts: num(text(r[idx.pts].cell)),
    };
    if (row.gd == null && row.gf != null && row.ga != null) row.gd = row.gf - row.ga;
    if (status.length) row.status = status;
    const color = colorOf(r[idx.pos].cell) ?? colorOf(tcell);
    if (color) row.color = color;
    const note = noteCell ? text(noteCell) : "";
    if (note) row.note = note;
    rows.push(row);
  }
  if (rows.length < 3 || rows.every((x) => x.pld === 0)) return null;
  return { rows, ...notesAfter(table) };
};

/**
 * Máximos goleadores: primera tabla tras la sección "Top scorers" /
 * "Top goalscorers" / "Goalscorers" (Rank | Player | Club | Goals, con celdas
 * combinadas para los empates). Se descartan filas genéricas ("Various").
 */
const SCORERS_H = /^(top )?(goal ?)?scorers$|^top goal ?scorers$|^leading (goal)?scorers$/i;
const scorersOf = (doc, clubOf) => {
  const h = [...doc.querySelectorAll("h2, h3, h4")].find((x) => SCORERS_H.test(text(x)));
  if (!h) return null;
  let el = (h.closest(".mw-heading") ?? h).nextElementSibling;
  while (el && !el.matches(".mw-heading, h2, h3, h4")) {
    const table = el.matches("table.wikitable") ? el : el.querySelector?.("table.wikitable");
    if (table) {
      const g = grid(table);
      const header = g[0]?.map((x) => text(x?.cell)) ?? [];
      const col = (re) => header.findIndex((x) => re.test(x));
      const iRank = col(/^(rank|pos|#|r)/i), iPlayer = col(/^(player|scorer|goalscorer|name)/i), iClub = col(/^(club|team)/i), iGoals = col(/^goals?$/i);
      if (iPlayer < 0 || iGoals < 0) return null;
      const rows = [];
      for (const r of g.slice(1)) {
        const pcell = r[iPlayer]?.cell;
        const player = text(pcell);
        const goals = num(text(r[iGoals]?.cell));
        if (!player || goals == null || /^(various|tbd|tba|none)\b|\bplayers?$/i.test(player)) continue;
        const team = iClub >= 0 ? text(r[iClub]?.cell) || null : null;
        const link = iClub >= 0 ? r[iClub]?.cell?.querySelector("a[href^='/wiki/']")?.getAttribute("title") ?? null : null;
        const nat = pcell.querySelector(".flagicon a")?.getAttribute("title") ?? null;
        rows.push({
          rank: iRank >= 0 ? num(text(r[iRank]?.cell)) : null,
          player,
          ...(nat ? { nat } : {}),
          team,
          club: team ? clubOf(team, link) : null,
          goals,
        });
      }
      rows.forEach((x, i) => { if (x.rank == null) x.rank = i > 0 && rows[i - 1].goals === x.goals ? rows[i - 1].rank : i + 1; });
      return rows.length ? rows : null;
    }
    el = el.nextElementSibling;
  }
  return null;
};

const SEASON_RE = /^(\d{4}(?:[–-]\d{2,4})?)\s/;
const out = {};
const stats = { countries: 0, tables: 0, rows: 0, matched: 0, withForm: 0 };
for (const [iso, { base, candidates }] of Object.entries(seasons)) {
  const d1 = COUNTRY_LEAGUES[iso]?.leagues.find((l) => l.tier === 1);
  if (!d1) continue;
  // Club del listado de la liga ↔ artículo de Wikipedia (validado en club-squads).
  const byWiki = {};
  for (const [key, v] of Object.entries(squads)) {
    if (!v || !key.startsWith(iso + "|")) continue;
    byWiki[decodeURIComponent(v.wiki.split("/wiki/")[1]).replace(/_/g, " ")] = key.split("|")[1];
  }
  const names = d1.teams.map(([n]) => n);
  const clubOf = (name, link) => {
    if (link && byWiki[link]) return byWiki[link];
    const n = norm(name);
    const exact = names.find((c) => norm(c) === n);
    if (exact) return exact;
    const hit = names.filter((c) => { const a = norm(c); return a && n && (a.includes(n) || n.includes(a)); });
    return hit.length === 1 ? hit[0] : null;
  };

  const picked = [];
  const seen = new Set();
  for (const title of [...candidates, base]) {
    if (!fs.existsSync(fileOf(title))) continue;
    const html = fs.readFileSync(fileOf(title), "utf8");
    const resolved = html.match(/title:(.+?) -->/)?.[1] ?? title;
    if (seen.has(resolved)) continue;
    seen.add(resolved);
    const revid = html.match(/revid:(\d+)/)?.[1];
    const doc = new JSDOM(html).window.document;
    const tables = [...doc.querySelectorAll("table.wikitable")]
      .map((t) => ({ t, parsed: parseTable(t, clubOf) }))
      .filter((x) => x.parsed)
      .map(({ t, parsed }) => ({ name: headingOf(t), ...parsed }));
    if (!tables.length || !tables.some((t) => t.rows.some((r) => r.pld > 0))) continue;
    // Artículo de la liga: solo si la tabla dice a qué temporada corresponde.
    let season = resolved.match(SEASON_RE)?.[1]?.replace("-", "–") ?? null;
    if (!season) {
      season = tables.map((t) => t.name.match(/\b(20\d\d(?:[–-]\d{2,4})?)\b/)?.[1]).find(Boolean)?.replace("-", "–") ?? null;
      if (!season) continue;
    }
    const form = formByTeam(doc);
    for (const t of tables) for (const r of t.rows) {
      const f = form[r.team] ?? form[Object.keys(form).find((k) => norm(k) === norm(r.team))];
      if (f) { r.form = f; stats.withForm++; }
    }
    picked.push({
      season,
      article: resolved,
      url: `https://en.wikipedia.org/wiki/${encodeURIComponent(resolved.replace(/ /g, "_"))}`,
      revid: revid ? Number(revid) : null,
      tables,
      ...(season.match(/\d{4}/) && resolved.match(SEASON_RE) ? { scorers: scorersOf(doc, clubOf) ?? undefined } : {}),
    });
    if (!season.startsWith("2026") || picked.length === 2) break;
  }
  if (!picked.length) continue;
  out[iso] = { league: d1.id, seasons: picked };
  stats.countries++;
  for (const sn of picked) {
    stats.tables += sn.tables.length;
    for (const t of sn.tables) for (const r of t.rows) { stats.rows++; if (r.club) stats.matched++; }
  }
  console.log(iso, picked.map((sn) => `${sn.season}: ${sn.tables.map((t) => `${t.name || "—"}(${t.rows.length}, PJ≤${Math.max(...t.rows.map((r) => r.pld))})`).join(" · ")}`).join("  ||  "));
}
fs.writeFileSync(path.join(ROOT, "src/features/country/data/standings.json"), JSON.stringify(out) + "\n");
console.log(stats);
// Índice ligero (sin filas) para saber qué ligas tienen clasificación sin cargar el JSON completo.
const index = Object.fromEntries(Object.entries(out).map(([iso, v]) => [iso, {
  league: v.league,
  seasons: v.seasons.map((sn) => sn.season),
  updated: v.seasons[0].tables[0].updated ?? null,
  leader: v.seasons[0].tables[0].rows[0]?.club ?? v.seasons[0].tables[0].rows[0]?.team ?? null,
  scorers: v.seasons.some((sn) => sn.scorers?.length),
}]));
fs.writeFileSync(path.join(ROOT, "src/features/country/data/standingsIndex.json"), JSON.stringify(index) + "\n");
