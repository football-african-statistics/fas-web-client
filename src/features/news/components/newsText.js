import { teamLabel } from "../../competitions/data/international";
import { formatDayMonthYear } from "../../../lib/dateTime";
import { clubCrestSrc } from "../../country/data/clubBadge";
import { nationalCrestOf, nationalCrestUrl, nationalBadgeUrl } from "../../nationalTeams/data/teams";

/** Imagen de una noticia: escudo del protagonista, logo de la competición o de la CAF. */
export const newsImage = (n) => {
  if (n.club) return clubCrestSrc(n.club.iso, n.club.name);
  const tm = n.team;
  if (tm?.iso) return nationalCrestOf(tm.iso, n.gender) ? nationalCrestUrl(tm.iso, n.gender) : nationalBadgeUrl(tm.iso);
  if (tm?.club) return clubCrestSrc(tm.clubIso, tm.club);
  return n.logo ?? null;
};

const ENTITIES = { amp: "&", lt: "<", gt: ">", quot: '"', "#39": "'", apos: "'", nbsp: " " };

/**
 * Cuerpo de un artículo de la redacción (HTML o Markdown según la API) como
 * párrafos de texto plano. Nunca se inserta como HTML: así un artículo no
 * puede meter scripts ni estilos en la web.
 */
export const articleParagraphs = (body) =>
  String(body ?? "")
    .replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, "")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|h[1-6]|li|blockquote)>/gi, "\n")
    .replace(/<[^>]*>/g, "")
    .replace(/&(amp|lt|gt|quot|#39|apos|nbsp);/g, (_, e) => ENTITIES[e])
    .split(/\n/)
    .map((p) => p.trim())
    .filter(Boolean);

/**
 * Título y cuerpo de una noticia generada en el idioma de la web (plantillas
 * news.kinds.<kind>.title / body). Los artículos de la redacción (API) traen
 * su propio texto: el resumen, si lo hay, abre el cuerpo.
 */
export const newsText = (n, t, lang) => {
  if (n.article) {
    const body = articleParagraphs(n.article.body);
    const lead = n.article.summary?.trim();
    return { title: n.article.title, body: lead && body[0] !== lead ? [lead, ...body] : body };
  }
  const p = n.params;
  const name = (team) => (team ? teamLabel(team, lang) : "");
  // Ronda en minúscula dentro de la frase ("la fase de grupos"), salvo en árabe, que no tiene mayúsculas.
  const round = (k) => { const r = t(`intlComp.rounds.${k}`, k); return r.charAt(0).toLocaleLowerCase(lang) + r.slice(1); };
  const vars = {
    ...p,
    champion: name(p.champion), runnerUp: name(p.runnerUp),
    round: p.round ? round(p.round) : "",
    first: p.first ? formatDayMonthYear(p.first) : "",
    date: formatDayMonthYear(n.date),
    avg: p.n ? (p.goals / p.n).toFixed(2) : "0",
    winners: (p.winners ?? []).map(name).join(", "),
    extra: ((x) => (x ? ` (${x})` : ""))([p.legs > 1 ? t("news.aggregate", "on aggregate") : null, p.pens ? t("news.pens", { pens: p.pens, defaultValue: "{{pens}} on penalties" }) : null].filter(Boolean).join(", ")),
  };
  const body = [t(`news.kinds.${n.kind}.body`, vars)];
  if (n.kind === "round" && p.big) body.push(t("news.biggestWin", { home: name(p.big.home), away: name(p.big.away), score: `${p.big.home.score}-${p.big.away.score}`, defaultValue: "Biggest win: {{home}} {{score}} {{away}}." }));
  return { title: t(`news.kinds.${n.kind}.title`, vars), body };
};
